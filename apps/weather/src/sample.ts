import type { IconName } from '@studio/ui'

/**
 * What the Weather board shows until the app reads the National Weather Service for the mirror's
 * place (owner's decisions, 2026-12-08). Today is a Tuesday, as 2026-12-08 is.
 */
export const sample = {
  label: 'MY LOCATION',
  place: 'Cupertino',
  temperature: 63,
  condition: 'Partly Cloudy',
  high: 78,
  low: 53,
  hourly: [
    { hour: 'Now', icon: 'cloudSun', temperature: 63 },
    { hour: '10AM', icon: 'sun', temperature: 65 },
    { hour: '11AM', icon: 'sun', temperature: 69 },
    { hour: '12PM', icon: 'sun', temperature: 73 },
    { hour: '1PM', icon: 'sun', temperature: 75 },
    { hour: '2PM', icon: 'sun', temperature: 77 },
  ],
  daily: [
    { day: 'Today', icon: 'sun', low: 53, high: 78 },
    { day: 'Wed', icon: 'cloudSun', low: 54, high: 74 },
    { day: 'Thu', icon: 'rain', low: 50, high: 61 },
    { day: 'Fri', icon: 'cloud', low: 51, high: 66 },
    { day: 'Sat', icon: 'sun', low: 52, high: 72 },
  ],
} as const satisfies {
  hourly: ReadonlyArray<{ hour: string; icon: IconName; temperature: number }>
  daily: ReadonlyArray<{ day: string; icon: IconName; low: number; high: number }>
} & Record<string, unknown>

export type WeatherSample = typeof sample
