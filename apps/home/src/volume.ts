import type { CapabilityClient } from '@studio/bridge'
import { useCallback, useEffect, useRef, useState } from 'react'

/** iOS's volume steps: sixteen, from silent to full. */
export const VOLUME_STEPS = 16

/** How long the volume stays on the glass after the last press, in milliseconds. */
export const VOLUME_SHOWN_MS = 1500

export type VolumeAction = 'volumeUp' | 'volumeDown'

/** The level after a press of the remote's volume buttons: a step up or down, on the steps, within 0 and 1. */
export function stepVolume(level: number, action: VolumeAction): number {
  const at = Math.round(level * VOLUME_STEPS) + (action === 'volumeUp' ? 1 : -1)
  return Math.min(VOLUME_STEPS, Math.max(0, at)) / VOLUME_STEPS
}

/**
 * The speaker's level, through the shell's own connection, followed as the host tells of each
 * change (the speaker event). `press` moves it a step and shows it until VOLUME_SHOWN_MS after the
 * last press. Presses are taken in turn, each from the level the one before it set; the first reads
 * the level, unless an event has given it. `shown` is the level to show, or null.
 */
export function useVolume(host: CapabilityClient | null) {
  const level = useRef<number | null>(null)
  // The presses taken so far, each once the one before it is answered.
  const presses = useRef<Promise<void>>(Promise.resolve())
  const [shown, setShown] = useState<{ level: number } | null>(null)
  useEffect(() => {
    level.current = null
    if (host === null) return
    return host.on('speaker', ({ level: next }) => {
      level.current = next
      setShown((now) => (now === null || now.level === next ? now : { level: next }))
    })
  }, [host])
  useEffect(() => {
    if (shown === null) return
    const timer = setTimeout(() => setShown(null), VOLUME_SHOWN_MS)
    return () => clearTimeout(timer)
  }, [shown])
  const press = useCallback(
    (action: VolumeAction) => {
      if (host === null) return
      presses.current = presses.current
        .then(async () => {
          const next = stepVolume(level.current ?? (await host.speaker.getVolume()), action)
          level.current = next
          // A new state at each press, so the time it shows starts again.
          setShown({ level: next })
          await host.speaker.setVolume(next)
        })
        .catch((error: unknown) => console.error('The volume could not be set:', error))
    },
    [host],
  )
  return { shown: shown?.level ?? null, press }
}
