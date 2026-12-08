import type { AppProps } from '@studio/bridge'
import { forecast, locate } from '@studio/data'
import { useEffect, useState } from 'react'
import { type Loaded, Weather } from './Weather.tsx'

/** How often the forecast is fetched again while Weather is open. */
const REFRESH_MS = 30 * 60 * 1000

/**
 * Weather (owner, 2026-12-08): the National Weather Service forecast for the mirror's place, which
 * comes from the mirror's own internet address. A refresh that fails keeps the forecast shown.
 */
export default function WeatherApp(_props: AppProps) {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' })
  useEffect(() => {
    let open = true
    const load = async () => {
      try {
        const result = await forecast(await locate(), new Date())
        if (open) setLoaded({ state: 'ready', forecast: result })
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error)
        if (open)
          setLoaded((shown) => (shown.state === 'ready' ? shown : { state: 'failed', reason }))
      }
    }
    void load()
    const timer = setInterval(() => void load(), REFRESH_MS)
    return () => {
      open = false
      clearInterval(timer)
    }
  }, [])
  return <Weather loaded={loaded} />
}
