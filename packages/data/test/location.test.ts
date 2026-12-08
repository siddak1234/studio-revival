import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { forgetPlace, GEOJS_URL, LocationError, locate, placeFromGeoJs } from '../src/location.ts'

const geojs = JSON.parse(readFileSync(new URL('./fixtures/geojs.json', import.meta.url), 'utf8'))
const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

afterEach(() => forgetPlace())

describe('placeFromGeoJs', () => {
  it("reads GeoJS's place, its coordinates sent as strings", () => {
    expect(placeFromGeoJs(geojs)).toEqual({
      city: 'Cupertino',
      region: 'California',
      country: 'United States',
      latitude: 37.3229,
      longitude: -122.0322,
      timeZone: 'America/Los_Angeles',
    })
  })

  it('names the place by its region, or its country, when GeoJS gives no city', () => {
    expect(placeFromGeoJs({ ...geojs, city: undefined }).city).toBe('California')
    expect(placeFromGeoJs({ ...geojs, city: ' ', region: '' }).city).toBe('United States')
  })

  it('refuses an answer without coordinates or a known time zone', () => {
    for (const bad of [
      null,
      { ...geojs, latitude: '' },
      { ...geojs, longitude: 'east' },
      { ...geojs, latitude: '91' },
      { ...geojs, timezone: '' },
      { ...geojs, timezone: 'Mars/Olympus' },
    ]) {
      expect(() => placeFromGeoJs(bad), JSON.stringify(bad)).toThrow(LocationError)
    }
  })
})

describe('locate', () => {
  it('asks GeoJS once and shares the answer while it is fresh', async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request) => answer(geojs))
    const first = await locate(fetcher, 0)
    const second = await locate(fetcher, 1000)
    expect(second).toEqual(first)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher.mock.calls[0]?.[0]).toBe(GEOJS_URL)
    await locate(fetcher, 6 * 60 * 60 * 1000)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('keeps no failed lookup, so the next caller asks again', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(answer({ error: 'busy' }, 503))
      .mockResolvedValueOnce(answer(geojs))
    await expect(locate(fetcher, 0)).rejects.toThrow('HTTP 503')
    await expect(locate(fetcher, 1)).resolves.toMatchObject({ city: 'Cupertino' })
  })
})
