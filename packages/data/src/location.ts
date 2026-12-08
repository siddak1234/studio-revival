/**
 * The mirror's place, from its own internet address: the owner's decision of 2026-12-08, "internet
 * address only, no fallback". GeoJS answers over HTTPS with no key and allows calls from a web
 * page (checked 2026-12-08). The lookup runs on the glass, so it reports the mirror's own network.
 */
export interface Place {
  city: string
  region: string
  country: string
  latitude: number
  longitude: number
  /** The place's IANA time zone, such as America/Chicago. */
  timeZone: string
}

export const GEOJS_URL = 'https://get.geojs.io/v1/ip/geo.json'

/** Why there is no place: the service failed, or its answer had no usable place. */
export class LocationError extends Error {}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function isTimeZone(zone: string): boolean {
  if (zone === '') return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** The place in GeoJS's answer; throws LocationError when it has no coordinates or time zone. */
export function placeFromGeoJs(body: unknown): Place {
  if (typeof body !== 'object' || body === null) {
    throw new LocationError('the location service answered with no object')
  }
  const answer = body as Record<string, unknown>
  // GeoJS sends the coordinates as strings.
  const latitude = Number(answer.latitude)
  const longitude = Number(answer.longitude)
  if (
    text(answer.latitude) === '' ||
    text(answer.longitude) === '' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new LocationError('the location service gave no coordinates')
  }
  const timeZone = text(answer.timezone)
  if (!isTimeZone(timeZone)) {
    throw new LocationError(`the location service gave no known time zone: "${timeZone}"`)
  }
  const region = text(answer.region)
  const country = text(answer.country)
  // GeoJS leaves out the city for some addresses: then the region, or the country, names the place.
  return {
    city: text(answer.city) || region || country,
    region,
    country,
    latitude,
    longitude,
    timeZone,
  }
}

async function lookUp(fetcher: typeof fetch): Promise<Place> {
  const response = await fetcher(GEOJS_URL, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new LocationError(`the location service answered HTTP ${response.status}`)
  return placeFromGeoJs(await response.json())
}

const SIX_HOURS = 6 * 60 * 60 * 1000
let shared: { at: number; place: Promise<Place> } | null = null

/**
 * The mirror's place. One lookup serves every caller for `maxAgeMs` (six hours): Clock and Weather
 * share it. A lookup that fails is not kept, so the next caller tries again.
 */
export function locate(
  fetcher: typeof fetch = fetch,
  now: number = Date.now(),
  maxAgeMs: number = SIX_HOURS,
): Promise<Place> {
  if (shared !== null && now - shared.at < maxAgeMs) return shared.place
  const place = lookUp(fetcher)
  const entry = { at: now, place }
  shared = entry
  place.catch(() => {
    if (shared === entry) shared = null
  })
  return place
}

/** Forgets the shared lookup (tests). */
export function forgetPlace(): void {
  shared = null
}
