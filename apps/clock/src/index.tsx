import type { AppProps } from '@studio/bridge'
import { clockFace, dayLabel, locate, type Place, zoneDifference } from '@studio/data'
import { useEffect, useReducer, useState } from 'react'
import { type City, Clock } from './Clock.tsx'
import { startChime } from './chime.ts'
import { clockStep, initialClock, remaining } from './state.ts'

/** The world clock's other cities, as the approved board draws them. */
const WORLD = [
  { name: 'New York', zone: 'America/New_York' },
  { name: 'London', zone: 'Europe/London' },
] as const

/**
 * Clock (owner, 2026-12-08): the time where the mirror is, from its own internet address, the
 * world clock and a timer, driven by the phone remote (state.ts says how).
 */
export default function ClockApp({ onInput }: AppProps) {
  const [state, dispatch] = useReducer(clockStep, initialClock)
  const [now, setNow] = useState(() => Date.now())
  const [place, setPlace] = useState<Place | null>(null)

  useEffect(
    () => onInput((input) => dispatch({ type: 'input', action: input.action, now: Date.now() })),
    [onInput],
  )
  // The face redraws each second; a running timer every quarter second.
  useEffect(() => {
    const every = state.timer.phase === 'running' ? 250 : 1000
    const ticking = setInterval(() => {
      const at = Date.now()
      setNow(at)
      dispatch({ type: 'tick', now: at })
    }, every)
    return () => clearInterval(ticking)
  }, [state.timer.phase])
  useEffect(() => {
    let open = true
    locate().then(
      (found) => {
        if (open) setPlace(found)
      },
      // Without a place the clock keeps the engine's own time zone and names no city.
      () => undefined,
    )
    return () => {
      open = false
    }
  }, [])
  useEffect(() => (state.timer.phase === 'done' ? startChime() : undefined), [state.timer.phase])

  const home = place?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const at = new Date(now)
  const offset = (zone: string) => {
    const hours = zoneDifference(at, zone, home)
    return `${dayLabel(at, zone, home)}, ${hours >= 0 ? '+' : ''}${hours}HRS`
  }
  const cities: City[] = [
    { name: place?.city ?? 'Here', offset: offset(home), face: clockFace(at, home) },
    ...WORLD.filter((city) => city.zone !== home).map((city) => ({
      name: city.name,
      offset: offset(city.zone),
      face: clockFace(at, city.zone),
    })),
  ]
  return (
    <Clock
      state={state}
      here={clockFace(at, home)}
      cities={cities}
      left={remaining(state.timer, now)}
    />
  )
}
