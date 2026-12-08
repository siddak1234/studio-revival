import { useEffect, useState } from 'react'
import { locate, type Place } from './src/location.ts'

/**
 * The mirror's place, once the lookup the apps share answers (locate): null until then, and when
 * it fails, as there is no fallback (owner's decision, 2026-12-08).
 */
export function usePlace(): Place | null {
  const [place, setPlace] = useState<Place | null>(null)
  useEffect(() => {
    let open = true
    locate().then(
      (found) => {
        if (open) setPlace(found)
      },
      () => undefined,
    )
    return () => {
      open = false
    }
  }, [])
  return place
}

/** The time zone of the mirror's place; until that is known, or without it, the engine's own. */
export function usePlaceZone(): string {
  return usePlace()?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
}
