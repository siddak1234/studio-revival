import { describe, expect, it } from 'vitest'
import {
  type Calendar,
  CalendarError,
  calendarMonth,
  NO_TITLE,
  readCalendar,
} from '../src/calendar.ts'

// 11:41 AM in Chicago on Tuesday, December 8, 2026: the visual tests' moment.
const now = new Date('2026-12-08T17:41:00Z')
const CHICAGO = 'America/Chicago'

/** America/Chicago as Google Calendar defines it in a feed. */
const chicago = [
  'BEGIN:VTIMEZONE',
  'TZID:America/Chicago',
  'X-LIC-LOCATION:America/Chicago',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:-0600',
  'TZOFFSETTO:-0500',
  'TZNAME:CDT',
  'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:-0500',
  'TZOFFSETTO:-0600',
  'TZNAME:CST',
  'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

/** One VEVENT, from its properties' lines. */
const vevent = (...lines: string[]) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT']

/** A feed in Google Calendar's shape, its lines ending in CRLF: its time zone, then `events`. */
const feed = (...events: string[][]) =>
  [
    'BEGIN:VCALENDAR',
    'PRODID:-//Google Inc//Google Calendar 70.9054//EN',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-TIMEZONE:America/Chicago',
    ...chicago,
    ...events.flat(),
    'END:VCALENDAR',
    '',
  ].join('\r\n')

const month = (calendar: Calendar, zone = CHICAGO) => calendarMonth(calendar, now, zone).events

describe('the month', () => {
  it("is today's on the mirror's clock, with no events while there is no calendar", () => {
    expect(calendarMonth(null, now, CHICAGO)).toEqual({
      year: 2026,
      month: 'December',
      firstWeekday: 2,
      days: 31,
      today: 8,
      weekday: 'Tuesday',
      date: 'December 8, 2026',
      events: {},
    })
    // Already Wednesday the 9th in Tokyo.
    expect(calendarMonth(null, now, 'Asia/Tokyo')).toMatchObject({ today: 9, weekday: 'Wednesday' })
    expect(calendarMonth(null, new Date('2027-02-10T12:00:00Z'), CHICAGO)).toMatchObject({
      month: 'February',
      firstWeekday: 1,
      days: 28,
    })
  })
})

describe('a feed', () => {
  it("puts an event in its own zone on the mirror's clock", () => {
    const lunch = readCalendar(
      feed(
        vevent(
          'UID:lunch@example.com',
          'DTSTART;TZID=America/Chicago:20261208T123000',
          'DTEND;TZID=America/Chicago:20261208T133000',
          'SUMMARY:Lunch with Sam',
        ),
      ),
    )
    expect(month(lunch)[8]).toEqual([{ title: 'Lunch with Sam', start: 750, end: 810 }])
    expect(month(lunch, 'America/New_York')[8]).toEqual([
      { title: 'Lunch with Sam', start: 810, end: 870 },
    ])
  })

  it('reads UTC times as instants, and floating times as readings of any clock', () => {
    const calendar = readCalendar(
      feed(
        vevent('UID:a', 'DTSTART:20261208T150000Z', 'DTEND:20261208T153000Z', 'SUMMARY:Call'),
        vevent('UID:b', 'DTSTART:20261208T070000', 'DTEND:20261208T074500', 'SUMMARY:Run'),
      ),
    )
    expect(month(calendar)[8]).toEqual([
      { title: 'Run', start: 420, end: 465 },
      { title: 'Call', start: 540, end: 570 },
    ])
    // At the same start, the one that ends first comes first.
    expect(month(calendar, 'America/Los_Angeles')[8]).toEqual([
      { title: 'Call', start: 420, end: 450 },
      { title: 'Run', start: 420, end: 465 },
    ])
  })

  it('reads a zone the feed names without defining it by the engine’s own rules for it', () => {
    const calendar = readCalendar(
      feed(
        vevent(
          'UID:london',
          'DTSTART;TZID=Europe/London:20261208T140000',
          'DTEND;TZID=Europe/London:20261208T143000',
          'SUMMARY:London sync',
        ),
      ),
    )
    expect(month(calendar)[8]).toEqual([{ title: 'London sync', start: 480, end: 510 }])
  })

  it('expands a weekly event across a clock change, leaving out removed and cancelled occurrences', () => {
    const calendar = readCalendar(
      feed(
        // Every Monday, Tuesday and Thursday at 9:00 in Chicago, from before the clocks went back.
        vevent(
          'UID:standup@example.com',
          'DTSTART;TZID=America/Chicago:20261102T090000',
          'DTEND;TZID=America/Chicago:20261102T093000',
          'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,TH',
          'EXDATE;TZID=America/Chicago:20261203T090000',
          'SUMMARY:Standup',
        ),
        // Thursday the 10th moved to 10:00.
        vevent(
          'UID:standup@example.com',
          'RECURRENCE-ID;TZID=America/Chicago:20261210T090000',
          'DTSTART;TZID=America/Chicago:20261210T100000',
          'DTEND;TZID=America/Chicago:20261210T103000',
          'SUMMARY:Standup',
        ),
        // Tuesday the 15th cancelled.
        vevent(
          'UID:standup@example.com',
          'RECURRENCE-ID;TZID=America/Chicago:20261215T090000',
          'DTSTART;TZID=America/Chicago:20261215T090000',
          'DTEND;TZID=America/Chicago:20261215T093000',
          'STATUS:CANCELLED',
          'SUMMARY:Standup',
        ),
        // Another event's moved occurrence, whose own event is not in the feed: an event of its own.
        vevent(
          'UID:other@example.com',
          'RECURRENCE-ID;TZID=America/Chicago:20261208T090000',
          'DTSTART;TZID=America/Chicago:20261208T160000',
          'DTEND;TZID=America/Chicago:20261208T163000',
          'SUMMARY:Review',
        ),
      ),
    )
    const events = month(calendar)
    const standups = Object.entries(events)
      .filter(([, list]) => list.some((event) => event.title === 'Standup'))
      .map(([day]) => Number(day))
    expect(standups).toEqual([1, 7, 8, 10, 14, 17, 21, 22, 24, 28, 29, 31])
    expect(events[1]).toEqual([{ title: 'Standup', start: 540, end: 570 }])
    expect(events[10]).toEqual([{ title: 'Standup', start: 600, end: 630 }])
    expect(events[8]).toEqual([
      { title: 'Standup', start: 540, end: 570 },
      { title: 'Review', start: 960, end: 990 },
    ])
  })

  it('expands an event that started years ago', () => {
    const calendar = readCalendar(
      feed(
        vevent(
          'UID:book-club',
          'DTSTART;TZID=America/Chicago:20160106T190000',
          'DTEND;TZID=America/Chicago:20160106T200000',
          'RRULE:FREQ=MONTHLY;BYDAY=2TH',
          'SUMMARY:Book club',
        ),
      ),
    )
    expect(month(calendar)[10]).toEqual([{ title: 'Book club', start: 1140, end: 1200 }])
  })

  it('puts an all-day event on each of its days, before the timed ones', () => {
    const calendar = readCalendar(
      feed(
        vevent('UID:xmas', 'DTSTART;VALUE=DATE:20261225', 'SUMMARY:Christmas'),
        vevent(
          'UID:trip',
          'DTSTART;VALUE=DATE:20261218',
          'DTEND;VALUE=DATE:20261221',
          'SUMMARY:Trip',
        ),
        vevent(
          'UID:dinner',
          'DTSTART;TZID=America/Chicago:20261218T190000',
          'DTEND;TZID=America/Chicago:20261218T210000',
          'SUMMARY:Team dinner',
        ),
        vevent(
          'UID:nov',
          'DTSTART;VALUE=DATE:20261130',
          'DTEND;VALUE=DATE:20261202',
          'SUMMARY:Conference',
        ),
      ),
    )
    const events = month(calendar)
    expect(events[25]).toEqual([{ title: 'Christmas', start: null, end: null }])
    expect(events[18]).toEqual([
      { title: 'Trip', start: null, end: null },
      { title: 'Team dinner', start: 1140, end: 1260 },
    ])
    expect(events[20]).toEqual([{ title: 'Trip', start: null, end: null }])
    expect(events[21]).toBeUndefined()
    expect(events[1]).toEqual([{ title: 'Conference', start: null, end: null }])
    expect(events[2]).toBeUndefined()
    // A whole day is the same day in any zone.
    expect(month(calendar, 'Asia/Tokyo')[25]).toEqual(events[25])
  })

  it('puts an event that crosses midnight on both days, each part within its day', () => {
    const calendar = readCalendar(
      feed(
        vevent(
          'UID:late',
          'DTSTART;TZID=America/Chicago:20261208T230000',
          'DTEND;TZID=America/Chicago:20261209T010000',
          'SUMMARY:Late show',
        ),
        vevent('UID:moment', 'DTSTART;TZID=America/Chicago:20261209T080000', 'SUMMARY:Reminder'),
      ),
    )
    const events = month(calendar)
    expect(events[8]).toEqual([{ title: 'Late show', start: 1380, end: 1440 }])
    expect(events[9]).toEqual([
      { title: 'Late show', start: 0, end: 60 },
      { title: 'Reminder', start: 480, end: 480 },
    ])
  })

  it('leaves out a cancelled event, names an untitled one, and keeps the rest when one is unreadable', () => {
    const calendar = readCalendar(
      feed(
        vevent(
          'UID:cancelled',
          'DTSTART;TZID=America/Chicago:20261208T100000',
          'DTEND;TZID=America/Chicago:20261208T110000',
          'STATUS:CANCELLED',
          'SUMMARY:Cancelled',
        ),
        vevent(
          'UID:untitled',
          'DTSTART;TZID=America/Chicago:20261208T140000',
          'DTEND;TZID=America/Chicago:20261208T150000',
        ),
        vevent('UID:no-start', 'SUMMARY:No start'),
      ),
    )
    expect(month(calendar)[8]).toEqual([{ title: NO_TITLE, start: 840, end: 900 }])
  })

  it('reads a feed that starts with a byte order mark, and refuses text that is no calendar', () => {
    const text = feed(vevent('UID:a', 'DTSTART;VALUE=DATE:20261208', 'SUMMARY:Day off'))
    expect(month(readCalendar(`﻿${text}`))[8]).toEqual([
      { title: 'Day off', start: null, end: null },
    ])
    expect(() => readCalendar('<!doctype html><title>Sign in</title>')).toThrow(CalendarError)
    expect(() => readCalendar('')).toThrow(CalendarError)
    expect(() => readCalendar('BEGIN:VCARD\r\nVERSION:4.0\r\nEND:VCARD\r\n')).toThrow(CalendarError)
  })
})

describe('the sample calendar (@studio/data/testing)', () => {
  it("lays out the Calendar board's December in Cupertino", async () => {
    const { SAMPLE_CALENDAR } = await import('../testing.ts')
    const december = calendarMonth(readCalendar(SAMPLE_CALENDAR), now, 'America/Los_Angeles')
    const titles = Object.fromEntries(
      Object.entries(december.events).map(([day, list]) => [day, list.map((event) => event.title)]),
    )
    expect(titles).toEqual({
      1: ['Standup'],
      3: ['Dentist'],
      5: ['Hike'],
      7: ['Standup', 'Yoga'],
      8: ['Standup', 'Lunch with Sam', 'Yoga'],
      10: ['Book club'],
      12: ['Hike'],
      14: ['Standup'],
      15: ['Haircut'],
      17: ['Team dinner'],
      19: ['Hike'],
      21: ['Standup'],
      24: ['Christmas Eve'],
      25: ['Christmas'],
      28: ['Standup'],
      31: ["New Year's Eve"],
    })
    expect(december.events[8]).toEqual([
      { title: 'Standup', start: 540, end: 570 },
      { title: 'Lunch with Sam', start: 750, end: 810 },
      { title: 'Yoga', start: 1080, end: 1140 },
    ])
  })
})
