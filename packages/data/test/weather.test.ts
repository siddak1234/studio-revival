import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { buildForecast, forecast, iconFor, NWS, WeatherError } from '../src/weather.ts'

/** The service's answers for Cupertino, recorded on 2026-12-08 at 11 AM Pacific. */
const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'))
const points = fixture('nws-points.json')
const hourly = fixture('nws-hourly.json')
const twelve = fixture('nws-forecast.json')
const now = new Date('2026-12-08T11:20:00-08:00')

describe('buildForecast', () => {
  const built = buildForecast(points, hourly, twelve, now)

  it("names the point's place and reads now from the current hour", () => {
    expect(built.place).toBe('Cupertino')
    expect(built.temperature).toBe(58)
    expect(built.condition).toBe('Sunny')
    expect(built.icon).toBe('sun')
  })

  it("takes today's high from its daytime period and its low from tonight's", () => {
    expect(built.high).toBe(62)
    expect(built.low).toBe(43)
  })

  it('lists now and the next five hours, in the place’s time zone', () => {
    expect(built.hourly.map((hour) => hour.label)).toEqual([
      'Now',
      '12PM',
      '1PM',
      '2PM',
      '3PM',
      '4PM',
    ])
    expect(built.hourly.map((hour) => hour.temperature)).toEqual([58, 60, 62, 62, 62, 61])
  })

  it('lists today and the next four days', () => {
    expect(built.daily.map((day) => day.label)).toEqual(['Today', 'Wed', 'Thu', 'Fri', 'Sat'])
    expect(built.daily[1]).toEqual({ label: 'Wed', icon: 'sun', low: 44, high: 66 })
  })

  it('skips hours already past', () => {
    const later = buildForecast(points, hourly, twelve, new Date('2026-12-08T13:05:00-08:00'))
    expect(later.hourly[0]).toMatchObject({ label: 'Now', temperature: 62 })
  })

  it('refuses answers without what the screen reads', () => {
    expect(() => buildForecast({}, hourly, twelve, now)).toThrow(WeatherError)
    expect(() => buildForecast(points, { properties: { periods: [] } }, twelve, now)).toThrow(
      'no periods',
    )
  })
})

describe('iconFor', () => {
  it('pictures the first condition of an icon address, by day or night', () => {
    const icon = (code: string, day = true) =>
      iconFor(`${NWS}/icons/land/${day ? 'day' : 'night'}/${code}?size=small`, day)
    expect(icon('skc')).toBe('sun')
    expect(icon('few', false)).toBe('moon')
    expect(icon('sct')).toBe('cloudSun')
    expect(icon('wind_sct', false)).toBe('cloudMoon')
    expect(icon('bkn')).toBe('cloud')
    expect(icon('ovc')).toBe('cloud')
    expect(icon('fog')).toBe('cloud')
    expect(icon('rain,20')).toBe('rain')
    expect(icon('tsra_hi,40/rain,60')).toBe('rain')
    expect(icon('snow')).toBe('snow')
    expect(icon('rain_snow')).toBe('snow')
    expect(icon('something_new')).toBe('cloud')
  })
})

describe('forecast', () => {
  const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  const service = () =>
    vi.fn(async (url: string | URL | Request) => {
      const address = String(url)
      if (address.startsWith(`${NWS}/points/`)) return answer(points)
      if (address.endsWith('/forecast/hourly')) return answer(hourly)
      if (address.endsWith('/forecast')) return answer(twelve)
      return answer({}, 404)
    })

  it('asks for the point to four decimals, then both forecasts', async () => {
    const fetcher = service()
    const built = await forecast({ latitude: 37.322912, longitude: -122.03218 }, now, fetcher)
    expect(built.place).toBe('Cupertino')
    expect(fetcher.mock.calls.map(([url]) => String(url))).toEqual([
      `${NWS}/points/37.3229,-122.0322`,
      expect.stringMatching(/\/forecast\/hourly$/),
      expect.stringMatching(/\/forecast$/),
    ])
  })

  it('follows no address off the weather service, and reports its errors', async () => {
    const elsewhere = vi.fn(async () =>
      answer({
        properties: { forecast: 'https://example.com/f', forecastHourly: 'https://example.com/h' },
      }),
    )
    await expect(forecast({ latitude: 1, longitude: 2 }, now, elsewhere)).rejects.toThrow(
      'not a weather service address',
    )
    const down = vi.fn(async () => answer({}, 500))
    await expect(forecast({ latitude: 1, longitude: 2 }, now, down)).rejects.toThrow('HTTP 500')
  })
})
