// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePlace, usePlaceZone } from '../react.ts'
import { forgetPlace, LocationError, locate } from '../src/location.ts'

// GeoJS's recorded answer, the one @studio/data/testing serves, read by its path: in a browser-like
// environment Vite turns `new URL(path, import.meta.url)` into an address on jsdom's page.
const recorded = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'fixtures/geojs.json'),
  'utf8',
)

afterEach(() => {
  cleanup()
  forgetPlace()
  vi.unstubAllGlobals()
})

/** GeoJS's recorded answer, Cupertino's, with `change` made to its body. */
const geojs = (change: Record<string, unknown> = {}) =>
  new Response(JSON.stringify({ ...JSON.parse(recorded), ...change }), {
    headers: { 'content-type': 'application/json' },
  })

describe('usePlace', () => {
  it('is null until the lookup answers, then the mirror’s place', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => geojs()),
    )
    const { result } = renderHook(() => usePlace())
    expect(result.current).toBeNull()
    await waitFor(() => expect(result.current?.city).toBe('Cupertino'))
    expect(result.current?.timeZone).toBe('America/Los_Angeles')
  })

  it('stays null when the lookup fails, as there is no fallback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 503 })),
    )
    // The lookup the hook joins, so the test can wait for its end, and for React to draw after it.
    const lookup = locate()
    const { result } = renderHook(() => usePlace())
    await act(() => expect(lookup).rejects.toBeInstanceOf(LocationError))
    expect(result.current).toBeNull()
  })
})

describe('usePlaceZone', () => {
  it('is the engine’s time zone until the place is known, then the place’s', async () => {
    const engine = Intl.DateTimeFormat().resolvedOptions().timeZone
    const away = engine === 'Asia/Tokyo' ? 'Europe/Lisbon' : 'Asia/Tokyo'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => geojs({ timezone: away })),
    )
    const { result } = renderHook(() => usePlaceZone())
    expect(result.current).toBe(engine)
    await waitFor(() => expect(result.current).toBe(away))
  })
})
