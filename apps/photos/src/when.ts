import { wallMinutes } from '@studio/data'

const formats = new Map<string, Intl.DateTimeFormat>()

/** `taken` written by `options`, on the clock of `zone`, in US English as the boards are. */
function written(taken: string, zone: string, options: Intl.DateTimeFormatOptions) {
  const key = `${zone} ${JSON.stringify(options)}`
  let format = formats.get(key)
  if (format === undefined) {
    format = new Intl.DateTimeFormat('en-US', { timeZone: zone, ...options })
    formats.set(key, format)
  }
  return format.format(new Date(taken))
}

/** The day of `at` on the clock of `zone`, counted from the epoch. */
const dayOf = (at: Date, zone: string) => Math.floor(wallMinutes(at, zone) / 1440)

/**
 * A photo's day, as the viewer's title says it on the clock of the mirror's place: Today,
 * Yesterday, a weekday within the week before, and the date before that.
 */
export function photoDay(taken: string, now: Date, zone: string): string {
  const days = dayOf(now, zone) - dayOf(new Date(taken), zone)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days > 1 && days < 7) return written(taken, zone, { weekday: 'long' })
  return written(taken, zone, { month: 'long', day: 'numeric', year: 'numeric' })
}

/** A photo's time, such as 9:41 AM. */
export const photoTime = (taken: string, zone: string) =>
  written(taken, zone, { hour: 'numeric', minute: '2-digit' })

/** The library's date, its newest photo's, such as Dec 8, 2026. */
export const libraryDate = (taken: string, zone: string) =>
  written(taken, zone, { month: 'short', day: 'numeric', year: 'numeric' })
