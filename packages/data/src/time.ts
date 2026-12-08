/** The time as a clock face shows it in one time zone: "9:41", "AM", "Tuesday, December 8". */
export interface ClockFace {
  time: string
  period: string
  date: string
}

/** One formatter for each zone and set of options: making one costs far more than using it. */
const formatters = new Map<string, Intl.DateTimeFormat>()

const parts = (at: Date, timeZone: string, options: Intl.DateTimeFormatOptions) => {
  const key = `${timeZone} ${JSON.stringify(options)}`
  let format = formatters.get(key)
  if (format === undefined) {
    format = new Intl.DateTimeFormat('en-US', { timeZone, ...options })
    formatters.set(key, format)
  }
  return Object.fromEntries(
    format.formatToParts(at).map((part) => [part.type, part.value]),
  ) as Partial<Record<Intl.DateTimeFormatPartTypes, string>>
}

export function clockFace(at: Date, timeZone: string): ClockFace {
  const clock = parts(at, timeZone, { hour: 'numeric', minute: '2-digit', hour12: true })
  const day = parts(at, timeZone, { weekday: 'long', month: 'long', day: 'numeric' })
  return {
    time: `${clock.hour}:${clock.minute}`,
    period: clock.dayPeriod ?? '',
    date: `${day.weekday}, ${day.month} ${day.day}`,
  }
}

/** Whether `zone` is a time zone this engine knows, such as America/Chicago. */
export function isTimeZone(zone: string): boolean {
  if (zone === '') return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/**
 * Minutes since the Unix epoch of the wall-clock time `at` shows in `timeZone`: Date.UTC's count
 * for that reading, so a day's midnight is a multiple of 1,440 whatever the zone.
 */
export function wallMinutes(at: Date, timeZone: string): number {
  const p = parts(at, timeZone, {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  })
  return (
    Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute)) /
    60000
  )
}

/**
 * The instant at which `timeZone`'s clocks read `wall` (minutes since the epoch, as wallMinutes
 * counts them). A reading a clock change repeats is its earlier instant; one it skips is read with
 * the offset before the change, a reading later: as a JavaScript Date reads local time.
 */
export function zonedInstant(wall: number, timeZone: string): Date {
  const offset = (instant: number) => wallMinutes(new Date(instant * 60_000), timeZone) - instant
  // The offsets a day either side: the same unless the clocks change in between.
  const before = offset(wall - 1440)
  const after = offset(wall + 1440)
  const reads = [wall - before, wall - after].filter(
    (instant) => wallMinutes(new Date(instant * 60_000), timeZone) === wall,
  )
  return new Date((reads.length > 0 ? Math.min(...reads) : wall - before) * 60_000)
}

/** How far `zone`'s clock is ahead of `home`'s at `at`, in hours (negative when behind). */
export function zoneDifference(at: Date, zone: string, home: string): number {
  return (wallMinutes(at, zone) - wallMinutes(at, home)) / 60
}

/** "Today", "Tomorrow" or "Yesterday": `zone`'s date at `at`, as seen from `home`'s. */
export function dayLabel(at: Date, zone: string, home: string): string {
  const day = (z: string) => Math.floor(wallMinutes(at, z) / 1440)
  const difference = day(zone) - day(home)
  return difference === 0 ? 'Today' : difference > 0 ? 'Tomorrow' : 'Yesterday'
}
