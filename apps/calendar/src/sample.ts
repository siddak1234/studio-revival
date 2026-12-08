/**
 * What the Calendar board shows until the app reads the owner's private calendar link (owner's
 * decisions, 2026-12-08): December 2026, today the 8th. Colours name Apple's system colours.
 */
export type Tint = 'blue' | 'green' | 'red' | 'orange' | 'purple'

export const sample = {
  year: 2026,
  month: 'December',
  /** December 1, 2026 is a Tuesday: two empty days before it, weeks starting on Sunday. */
  firstWeekday: 2,
  days: 31,
  today: 8,
  weekday: 'Tuesday',
  date: 'December 8, 2026',
  events: {
    1: [{ title: 'Standup', tint: 'blue' }],
    3: [{ title: 'Dentist', tint: 'red' }],
    5: [{ title: 'Hike', tint: 'green' }],
    7: [
      { title: 'Standup', tint: 'blue' },
      { title: 'Yoga', tint: 'purple' },
    ],
    8: [
      { title: 'Standup', tint: 'blue' },
      { title: 'Lunch with Sam', tint: 'green' },
      { title: 'Yoga', tint: 'purple' },
    ],
    10: [{ title: 'Book club', tint: 'orange' }],
    12: [{ title: 'Hike', tint: 'green' }],
    14: [{ title: 'Standup', tint: 'blue' }],
    15: [{ title: 'Haircut', tint: 'purple' }],
    17: [{ title: 'Team dinner', tint: 'red' }],
    19: [{ title: 'Hike', tint: 'green' }],
    21: [{ title: 'Standup', tint: 'blue' }],
    24: [{ title: 'Christmas Eve', tint: 'red' }],
    25: [{ title: 'Christmas', tint: 'red' }],
    28: [{ title: 'Standup', tint: 'blue' }],
    31: [{ title: "New Year's Eve", tint: 'orange' }],
  } as Record<number, ReadonlyArray<{ title: string; tint: Tint }>>,
  /** Today's timed events, in minutes after midnight. */
  agenda: [
    { title: 'Standup', tint: 'blue', start: 9 * 60, end: 9 * 60 + 30 },
    { title: 'Lunch with Sam', tint: 'green', start: 12 * 60 + 30, end: 13 * 60 + 30 },
    { title: 'Yoga', tint: 'purple', start: 18 * 60, end: 19 * 60 },
  ] as ReadonlyArray<{ title: string; tint: Tint; start: number; end: number }>,
} as const

export type CalendarSample = typeof sample
