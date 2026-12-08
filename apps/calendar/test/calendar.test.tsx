import type { CalendarMonth, DayEvent } from '@studio/data'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Calendar, monthCells } from '../src/Calendar.tsx'
import { columns, hoursShown } from '../src/day.ts'

const at = (title: string, start: number, end: number): DayEvent => ({ title, start, end })
const allDay = (title: string): DayEvent => ({ title, start: null, end: null })

/** The Calendar board's December 2026, today the 8th, as @studio/data lays a feed out. */
const december: CalendarMonth = {
  year: 2026,
  month: 'December',
  firstWeekday: 2,
  days: 31,
  today: 8,
  weekday: 'Tuesday',
  date: 'December 8, 2026',
  events: {
    1: [at('Standup', 540, 570)],
    7: [at('Standup', 540, 570), at('Yoga', 1080, 1140)],
    8: [at('Standup', 540, 570), at('Lunch with Sam', 750, 810), at('Yoga', 1080, 1140)],
    25: [allDay('Christmas')],
  },
}

describe('monthCells', () => {
  it('lays December 2026 out in five whole weeks, the 1st on a Tuesday', () => {
    const cells = monthCells(2, 31)
    expect(cells).toHaveLength(35)
    expect(cells.slice(0, 3).map((cell) => cell.day)).toEqual([null, null, 1])
    expect(cells[32]?.day).toBe(31)
    expect(cells.slice(33).map((cell) => cell.day)).toEqual([null, null])
    expect(cells.map((cell) => cell.place)).toEqual([...Array(35).keys()])
  })

  it('needs six weeks when the month reaches into a sixth', () => {
    expect(monthCells(6, 31)).toHaveLength(42)
  })
})

describe('the day', () => {
  it("shows the board's hours, widened to the day's events", () => {
    expect(hoursShown([])).toEqual({ first: 8, last: 20 })
    expect(hoursShown([{ start: 540, end: 570 }])).toEqual({ first: 8, last: 20 })
    expect(hoursShown([{ start: 6 * 60 + 30, end: 7 * 60 }])).toEqual({ first: 6, last: 20 })
    expect(hoursShown([{ start: 1380, end: 1440 }])).toEqual({ first: 8, last: 24 })
    // A moment late in the day still has room drawn for it.
    expect(hoursShown([{ start: 1430, end: 1430 }])).toEqual({ first: 8, last: 24 })
  })

  it('sets events that overlap side by side, and the rest across the width', () => {
    expect(
      columns([
        { start: 540, end: 600 },
        { start: 570, end: 630 },
        { start: 600, end: 660 },
        { start: 720, end: 780 },
      ]),
    ).toEqual([
      { column: 0, of: 2 },
      { column: 1, of: 2 },
      { column: 0, of: 2 },
      { column: 0, of: 1 },
    ])
    // A 10-minute event takes the room of 30, so one starting 20 minutes later sits beside it.
    expect(
      columns([
        { start: 540, end: 550 },
        { start: 560, end: 600 },
      ]),
    ).toEqual([
      { column: 0, of: 2 },
      { column: 1, of: 2 },
    ])
  })
})

describe('Calendar', () => {
  it('marks today in the month and shows at most two events a day', () => {
    const html = renderToStaticMarkup(<Calendar tab="Month" month={december} />)
    expect(html).toContain('December')
    expect(html).toContain('+1')
    expect(html).not.toContain('>Yoga</span><span')
  })

  it('shows one event a day in a month of six weeks', () => {
    const january: CalendarMonth = {
      ...december,
      year: 2027,
      month: 'January',
      firstWeekday: 5,
      today: 8,
      events: { 8: [at('Standup', 540, 570), at('Lunch', 750, 810)] },
    }
    const html = renderToStaticMarkup(<Calendar tab="Month" month={january} />)
    expect(html).toContain('>Standup</span>')
    expect(html).not.toContain('>Lunch</span>')
    expect(html).toContain('+1')
  })

  it('sets an event under an hour on one line in the day', () => {
    const html = renderToStaticMarkup(<Calendar tab="Day" month={december} />)
    expect(html).toContain('Standup · 9 AM')
    expect(html).toContain('12:30 PM – 1:30 PM')
    expect(html).not.toContain('all-day')
  })

  it("shows the day's all-day events in a row above its hours, three of them at most", () => {
    const html = renderToStaticMarkup(
      <Calendar tab="Day" month={{ ...december, today: 25, weekday: 'Friday' }} />,
    )
    expect(html).toContain('all-day')
    expect(html).toContain('>Christmas</span>')
    const busy = { ...december, events: { 8: ['A', 'B', 'C', 'D', 'E'].map(allDay) } }
    const crowded = renderToStaticMarkup(<Calendar tab="Day" month={busy} />)
    expect(crowded).toContain('>C</span>')
    expect(crowded).not.toContain('>D</span>')
    expect(crowded).toContain('+2')
  })

  it('says why no events show, in either tab', () => {
    const why = 'No calendar yet. Add its link on the phone remote, under Studio Mirror.'
    for (const tab of ['Month', 'Day'] as const) {
      const empty = { ...december, events: {} }
      expect(renderToStaticMarkup(<Calendar tab={tab} month={empty} status={why} />)).toContain(why)
      expect(renderToStaticMarkup(<Calendar tab={tab} month={empty} />)).not.toContain(why)
    }
  })
})
