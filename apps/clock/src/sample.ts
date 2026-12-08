/**
 * What the Clock board shows until the app reads the time and the mirror's place (owner's
 * decisions, 2026-12-08): Apple's own sample time, 9:41, and three cities.
 */
export const sample = {
  local: { time: '9:41', period: 'AM', date: 'Tuesday, December 8' },
  cities: [
    { name: 'Cupertino', offset: 'Today, +0HRS', time: '9:41', period: 'AM' },
    { name: 'New York', offset: 'Today, +3HRS', time: '12:41', period: 'PM' },
    { name: 'London', offset: 'Today, +8HRS', time: '5:41', period: 'PM' },
  ],
  timer: { hours: 0, minutes: 30, seconds: 0 },
  presets: [1, 5, 10, 15],
  recent: { time: '4:00', label: 'Tea' },
} as const

export type ClockSample = typeof sample
