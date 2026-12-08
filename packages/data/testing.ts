import { readFileSync } from 'node:fs'

/**
 * @studio/data's recorded answers, for tests that must not reach the internet: GeoJS placing the
 * mirror in Cupertino, and the National Weather Service's forecast for Cupertino, recorded on
 * 2026-12-08 at 11 AM Pacific.
 */
export const RECORDED_SERVICES = ['https://get.geojs.io/**', 'https://api.weather.gov/**'] as const

/**
 * A calendar feed in Google Calendar's shape, written by hand, not recorded: the Calendar board's
 * December 2026, in Cupertino's time zone, with a weekly event that has extra dates (RDATE), one
 * that ends after a count, and all-day events.
 */
export const SAMPLE_CALENDAR = readFileSync(
  new URL('./test/fixtures/calendar.ics', import.meta.url),
  'utf8',
)

/** The recorded answer for `url`, or null if none was recorded for it. */
export function recordedAnswer(url: string): { contentType: string; body: string } | null {
  const { host, pathname } = new URL(url)
  let file: string | null = null
  if (host === 'get.geojs.io') file = 'geojs.json'
  else if (host === 'api.weather.gov') {
    if (pathname.startsWith('/points/')) file = 'nws-points.json'
    else if (pathname.endsWith('/forecast/hourly')) file = 'nws-hourly.json'
    else if (pathname.endsWith('/forecast')) file = 'nws-forecast.json'
  }
  if (file === null) return null
  return {
    contentType: host === 'get.geojs.io' ? 'application/json' : 'application/geo+json',
    body: readFileSync(new URL(`./test/fixtures/${file}`, import.meta.url), 'utf8'),
  }
}
