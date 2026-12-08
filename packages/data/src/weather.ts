import type { Place } from './location.ts'

/**
 * The National Weather Service forecast for the mirror's place (owner's decisions, 2026-12-08):
 * called from the glass itself, with no proxy. api.weather.gov allows calls from any page
 * (FUP1-24). It covers the United States only, which is where the mirror is.
 */
export const NWS = 'https://api.weather.gov'

/** The icons the Weather screen draws (@studio/ui's icon set). */
export type WeatherIcon = 'sun' | 'moon' | 'cloudSun' | 'cloudMoon' | 'cloud' | 'rain' | 'snow'

export interface Forecast {
  /** The place the National Weather Service names for the point, such as Cupertino. */
  place: string
  temperature: number
  condition: string
  icon: WeatherIcon
  high: number
  low: number
  /** Now and the next five hours. */
  hourly: Array<{ label: string; icon: WeatherIcon; temperature: number }>
  /** Today and the next four days. */
  daily: Array<{ label: string; icon: WeatherIcon; low: number; high: number }>
}

export class WeatherError extends Error {}

interface Period {
  startTime: string
  isDaytime: boolean
  temperature: number
  shortForecast: string
  icon: string
}

function object(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throw new WeatherError(`${what} is missing`)
  return value as Record<string, unknown>
}

function string(value: unknown, what: string): string {
  if (typeof value !== 'string' || value === '') throw new WeatherError(`${what} is missing`)
  return value
}

/** The periods of a forecast answer, each checked for what the screen reads. */
function periods(body: unknown, what: string): Period[] {
  const list = object(object(body, what).properties, `${what}'s properties`).periods
  if (!Array.isArray(list) || list.length === 0) throw new WeatherError(`${what} has no periods`)
  return list.map((raw, index) => {
    const period = object(raw, `${what} period ${index}`)
    if (typeof period.temperature !== 'number') {
      throw new WeatherError(`${what} period ${index} has no temperature`)
    }
    return {
      startTime: string(period.startTime, `${what} period ${index}'s start`),
      isDaytime: period.isDaytime === true,
      temperature: period.temperature,
      shortForecast: string(period.shortForecast, `${what} period ${index}'s forecast`),
      icon: string(period.icon, `${what} period ${index}'s icon`),
    }
  })
}

/**
 * The icon for an NWS icon address, by its first condition code: in
 * .../icons/land/day/tsra_hi,40/rain,60?size=small that is tsra_hi.
 */
export function iconFor(url: string, isDaytime: boolean): WeatherIcon {
  const code = /\/icons\/land\/(?:day|night)\/([a-z_]+)/.exec(url)?.[1] ?? ''
  if (/snow|blizzard|sleet/.test(code)) return 'snow'
  if (/rain|fzra|tsra|tornado|hurricane|tropical/.test(code)) return 'rain'
  if (/^(wind_)?sct$/.test(code)) return isDaytime ? 'cloudSun' : 'cloudMoon'
  if (/^(wind_)?(skc|few)$|^(hot|cold)$/.test(code)) return isDaytime ? 'sun' : 'moon'
  // bkn, ovc, fog, haze, smoke, dust, and any code the service adds later.
  return 'cloud'
}

const dateIn = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso))

function hourLabel(iso: string, timeZone: string): string {
  const hour = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hour12: true }).format(
    new Date(iso),
  )
  // "10 AM" is drawn "10AM", as iOS sets hours.
  return hour.replace(/\s+/g, '')
}

const weekday = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(new Date(iso))

/**
 * The screen's forecast from the service's three answers: the point (its place and time zone), the
 * hourly forecast and the twelve-hour one. Hours already past at `now` are skipped. A day's high is
 * its daytime period's and its low the following night's, as the service defines them; a day with
 * one of those already past takes it from its remaining hours.
 */
export function buildForecast(
  points: unknown,
  hourlyBody: unknown,
  twelveHourBody: unknown,
  now: Date,
): Forecast {
  const properties = object(object(points, 'the point').properties, "the point's properties")
  const timeZone = string(properties.timeZone, "the point's time zone")
  const relative = object(
    object(properties.relativeLocation, "the point's place").properties,
    "the point's place",
  )
  const place = string(relative.city, "the point's city")
  const hours = periods(hourlyBody, 'the hourly forecast').filter(
    (period) => new Date(period.startTime).getTime() + 3600 * 1000 > now.getTime(),
  )
  const first = hours[0]
  if (first === undefined) throw new WeatherError('the hourly forecast has no hour from now on')
  const twelve = periods(twelveHourBody, 'the forecast')
  const today = dateIn(now.toISOString(), timeZone)
  const dates = [...new Set([today, ...twelve.map((period) => dateIn(period.startTime, timeZone))])]
    .filter((date) => date >= today)
    .slice(0, 5)
  const daily = dates.map((date, index) => {
    const on = (period: Period) => dateIn(period.startTime, timeZone) === date
    const day = twelve.find((period) => period.isDaytime && on(period))
    const night = twelve.find((period) => !period.isDaytime && on(period))
    const temperatures = hours.filter(on).map((period) => period.temperature)
    const high = day?.temperature ?? Math.max(...temperatures, night?.temperature ?? -Infinity)
    const low = night?.temperature ?? Math.min(...temperatures, day?.temperature ?? Infinity)
    const pictured = day ?? night ?? hours.find(on)
    if (pictured === undefined || !Number.isFinite(high) || !Number.isFinite(low)) {
      throw new WeatherError(`the forecast has nothing for ${date}`)
    }
    return {
      label: index === 0 ? 'Today' : weekday(pictured.startTime, timeZone),
      icon: iconFor(pictured.icon, pictured.isDaytime),
      low,
      high,
    }
  })
  const todayRow = daily[0]
  if (todayRow === undefined) throw new WeatherError('the forecast has no day from now on')
  return {
    place,
    temperature: first.temperature,
    condition: first.shortForecast,
    icon: iconFor(first.icon, first.isDaytime),
    high: todayRow.high,
    low: todayRow.low,
    hourly: hours.slice(0, 6).map((period, index) => ({
      label: index === 0 ? 'Now' : hourLabel(period.startTime, timeZone),
      icon: iconFor(period.icon, period.isDaytime),
      temperature: period.temperature,
    })),
    daily,
  }
}

/** Fetches the forecast for `place` and builds it; follows only addresses on api.weather.gov. */
export async function forecast(
  place: Pick<Place, 'latitude' | 'longitude'>,
  now: Date,
  fetcher: typeof fetch = fetch,
): Promise<Forecast> {
  const get = async (url: string) => {
    if (!url.startsWith(`${NWS}/`)) throw new WeatherError(`not a weather service address: ${url}`)
    const response = await fetcher(url, { headers: { Accept: 'application/geo+json' } })
    if (!response.ok) {
      throw new WeatherError(`the weather service answered HTTP ${response.status}`)
    }
    return response.json() as Promise<unknown>
  }
  // The service takes four decimals at most, and redirects other requests.
  const points = await get(
    `${NWS}/points/${place.latitude.toFixed(4)},${place.longitude.toFixed(4)}`,
  )
  const properties = object(object(points, 'the point').properties, "the point's properties")
  const [hourly, twelve] = await Promise.all([
    get(string(properties.forecastHourly, "the point's hourly forecast")),
    get(string(properties.forecast, "the point's forecast")),
  ])
  return buildForecast(points, hourly, twelve, now)
}
