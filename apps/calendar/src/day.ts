/** A timed event of one day: minutes after its midnight. */
export interface Timed {
  start: number
  end: number
}

/** The hours the day view always shows, as the Calendar board does: 8 AM to 8 PM. */
export const BOARD_HOURS = { first: 8, last: 20 } as const

/** The shortest an event is drawn, in minutes, so that a short one still has room for its line. */
export const SHORTEST = 30

/** The hours the day view shows: the board's, widened to every timed event of the day. */
export function hoursShown(events: readonly Timed[]): { first: number; last: number } {
  let { first, last }: { first: number; last: number } = BOARD_HOURS
  for (const event of events) {
    first = Math.min(first, Math.floor(event.start / 60))
    last = Math.max(last, Math.ceil(Math.max(event.end, event.start + SHORTEST) / 60))
  }
  return { first: Math.max(first, 0), last: Math.min(last, 24) }
}

/**
 * Side-by-side columns for a day's timed events, sorted by start, as iOS sets events that overlap:
 * each takes the first column free at its start, and the events that overlap, directly or through
 * others, share their width equally.
 */
export function columns(events: readonly Timed[]): Array<{ column: number; of: number }> {
  const placed = events.map(() => ({ column: 0, of: 1 }))
  let group: number[] = []
  let ends: number[] = []
  let groupEnd = Number.NEGATIVE_INFINITY
  const close = () => {
    for (const index of group) {
      const place = placed[index]
      if (place) place.of = ends.length
    }
  }
  events.forEach((event, index) => {
    const end = Math.max(event.end, event.start + SHORTEST)
    if (event.start >= groupEnd) {
      // Nothing before overlaps this event: a new group starts with it.
      close()
      group = []
      ends = []
      groupEnd = end
    }
    let column = ends.findIndex((taken) => taken <= event.start)
    if (column === -1) column = ends.length
    ends[column] = end
    const place = placed[index]
    if (place) place.column = column
    group.push(index)
    groupEnd = Math.max(groupEnd, end)
  })
  close()
  return placed
}
