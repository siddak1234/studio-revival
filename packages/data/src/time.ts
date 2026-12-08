/** The time as a clock face shows it in one time zone: "9:41", "AM", "Tuesday, December 8". */
export interface ClockFace {
  time: string
  period: string
  date: string
}

const parts = (at: Date, timeZone: string, options: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, ...options })
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  ) as Partial<Record<Intl.DateTimeFormatPartTypes, string>>

export function clockFace(at: Date, timeZone: string): ClockFace {
  const clock = parts(at, timeZone, { hour: 'numeric', minute: '2-digit', hour12: true })
  const day = parts(at, timeZone, { weekday: 'long', month: 'long', day: 'numeric' })
  return {
    time: `${clock.hour}:${clock.minute}`,
    period: clock.dayPeriod ?? '',
    date: `${day.weekday}, ${day.month} ${day.day}`,
  }
}

/** Minutes since the Unix epoch of the wall-clock time `at` shows in `timeZone`. */
function wallMinutes(at: Date, timeZone: string): number {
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
