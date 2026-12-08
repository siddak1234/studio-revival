import ICAL from 'ical.js'
import { isTimeZone, wallMinutes, zonedInstant } from './time.ts'

/**
 * The owner's calendar (owner's decisions, 2026-12-08): the iCalendar feed (RFC 5545) at the
 * private link the phone remote sets, which the host fetches, since the feed's server lets no page
 * read it (glass.schema.json, CalendarFeed). ical.js, Mozilla's parser, reads it; this lays its
 * events out by the mirror's clock.
 */

/** Why a feed gives no calendar. */
export class CalendarError extends Error {}

/** One occurrence of an event, by the clock of the time zone it was laid out in. */
export interface Occurrence {
  title: string
  /** An event of whole days, which falls on the same dates wherever the mirror is. */
  allDay: boolean
  /**
   * Its start and end, in minutes since the epoch as wallMinutes counts a clock's reading: an
   * all-day event runs from its first day's midnight to the midnight after its last.
   */
  start: number
  end: number
}

/** A calendar read from its feed, ready to lay out. */
export interface Calendar {
  /** The occurrences that overlap `from` to `to`, readings of `timeZone`'s clock, in no order. */
  occurrences(from: number, to: number, timeZone: string): Occurrence[]
}

/** The title of an event that has none, as Google Calendar shows it. */
export const NO_TITLE = '(No title)'

/** The most occurrences of one event looked at, from its first: a daily event of 54 years. */
const MAX_OCCURRENCES = 20_000

const DAY_SECONDS = 86_400

type Time = InstanceType<typeof ICAL.Time>
type Event = InstanceType<typeof ICAL.Event>
type Component = InstanceType<typeof ICAL.Component>

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

/**
 * Reads a feed's text. Throws CalendarError when it is no iCalendar text: a web page, say, from a
 * link that is not a calendar's. An event ical.js cannot read is left out, and the rest kept.
 */
export function readCalendar(feed: string): Calendar {
  let calendars: Component[]
  try {
    // A byte order mark is no part of the text; the hosts pass on what the server sent.
    const parsed: unknown[] = ICAL.parse(feed.replace(/^﻿/, ''))
    // One VCALENDAR parses to its jCal, several to a list of them.
    const roots = Array.isArray(parsed[0]) ? parsed : [parsed]
    calendars = roots.map((jcal) => new ICAL.Component(jcal as unknown[]))
  } catch (error) {
    throw new CalendarError(`the calendar link gives no calendar: ${messageOf(error)}`)
  }
  if (calendars.length === 0 || calendars.some((calendar) => calendar.name !== 'vcalendar')) {
    throw new CalendarError('the calendar link gives no calendar')
  }
  const events: Event[] = []
  for (const calendar of calendars) {
    const vevents = calendar.getAllSubcomponents('vevent')
    const uid = (vevent: Component) => String(vevent.getFirstPropertyValue('uid') ?? '')
    // An occurrence moved or cancelled (RECURRENCE-ID) belongs to the event with its UID alone.
    const exceptions = new Map<string, Component[]>()
    for (const vevent of vevents) {
      if (!vevent.hasProperty('recurrence-id')) continue
      exceptions.set(uid(vevent), [...(exceptions.get(uid(vevent)) ?? []), vevent])
    }
    const masters = new Set<string>()
    for (const vevent of vevents) {
      if (vevent.hasProperty('recurrence-id')) continue
      masters.add(uid(vevent))
      try {
        const own = exceptions.get(uid(vevent)) ?? []
        events.push(new ICAL.Event(vevent, { strictExceptions: true, exceptions: own }))
      } catch {
        // Left out; the rest are kept.
      }
    }
    // A moved occurrence whose event the feed leaves out (an invitation to one meeting of a
    // series, say) is an event of its own.
    for (const [id, orphans] of exceptions) {
      if (masters.has(id)) continue
      for (const vevent of orphans) {
        try {
          events.push(new ICAL.Event(vevent, { exceptions: [] }))
        } catch {
          // Left out; the rest are kept.
        }
      }
    }
  }
  return {
    occurrences(from, to, timeZone) {
      const found: Occurrence[] = []
      for (const event of events) {
        try {
          expand(event, from, to, timeZone, found)
        } catch {
          // An event whose dates ical.js cannot work out is left out; the rest are kept.
        }
      }
      return found
    },
  }
}

const cancelled = (component: Component) =>
  String(component.getFirstPropertyValue('status') ?? '').toUpperCase() === 'CANCELLED'

const tzid = (component: Component, name: 'dtstart' | 'dtend'): string | null => {
  const id = component.getFirstProperty(name)?.getParameter('tzid')
  return typeof id === 'string' ? id : null
}

/**
 * Where `time` falls on `zone`'s clock, in minutes since the epoch as wallMinutes counts them.
 * `named` is the TZID its property gave, for a zone the feed names but does not define.
 */
function reading(time: Time, named: string | null, zone: string): number {
  const fields = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute) / 60_000
  // A date is a calendar day, which falls on the same dates wherever the mirror is.
  if (time.isDate) return fields
  // An instant: in UTC, or in a time zone the feed defines (VTIMEZONE).
  if (time.zone !== undefined && time.zone !== ICAL.Timezone.localTimezone) {
    return wallMinutes(new Date(time.toUnixTime() * 1000), zone)
  }
  // A zone the feed names without defining it, which RFC 5545 does not allow: this engine's own
  // rules for that zone, if it knows it.
  if (named !== null && named !== zone && isTimeZone(named)) {
    return wallMinutes(zonedInstant(fields, named), zone)
  }
  // A floating time (RFC 5545, 3.3.5) reads the same on every clock: on the mirror, the mirror's.
  return fields
}

/** Adds the occurrences of `event` that overlap `from` to `to` on `zone`'s clock to `into`. */
function expand(event: Event, from: number, to: number, zone: string, into: Occurrence[]): void {
  if (cancelled(event.component)) return
  const add = (item: Event, start: Time, end: Time, endFrom: 'dtstart' | 'dtend') => {
    if (cancelled(item.component)) return
    const first = reading(start, tzid(item.component, 'dtstart'), zone)
    const last = Math.max(first, reading(end, tzid(item.component, endFrom), zone))
    // A moment (an event that ends as it starts) still falls on its day.
    if (first < to && (last > from || (last === first && first >= from))) {
      into.push({
        title: item.summary?.trim() || NO_TITLE,
        allDay: start.isDate,
        start: first,
        end: last,
      })
    }
  }
  const ownEnd = (item: Event) => (item.component.hasProperty('dtend') ? 'dtend' : 'dtstart')
  if (!event.isRecurring()) {
    add(event, event.startDate, event.endDate, ownEnd(event))
    return
  }
  // Occurrences come in the order of their recurrence ids. Bounds a day wider than the window
  // allow for any zone's offset, so only the occurrences near the window are worked out; one moved
  // into the window from far outside it is missed.
  const after = zonedInstant(from, zone).getTime() / 1000 - DAY_SECONDS - event.duration.toSeconds()
  const before = zonedInstant(to, zone).getTime() / 1000 + DAY_SECONDS
  const iterator = event.iterator()
  for (let count = 0; count < MAX_OCCURRENCES; count++) {
    const next = iterator.next()
    if (!next) return
    const at = next.toUnixTime()
    if (at >= before) return
    if (at < after) continue
    const details = event.getOccurrenceDetails(next)
    // A standard occurrence ends its duration after it starts, in its start's zone.
    const moved = details.item !== event
    add(details.item, details.startDate, details.endDate, moved ? ownEnd(details.item) : 'dtstart')
  }
}

/** An event as one day shows it. */
export interface DayEvent {
  title: string
  /** Minutes after the day's midnight, kept within the day; null for an all-day event. */
  start: number | null
  end: number | null
}

/** The month of today on a clock, and each of its days' events: what the Calendar app shows. */
export interface CalendarMonth {
  year: number
  /** The month's name, such as December. */
  month: string
  /** The weekday of the month's 1st, 0 for Sunday. */
  firstWeekday: number
  /** How many days the month has. */
  days: number
  /** Today's day of the month. */
  today: number
  /** Today's weekday, such as Tuesday. */
  weekday: string
  /** Today's date, such as December 8, 2026. */
  date: string
  /** Each day's events, by day of the month: all-day ones first, then the rest by start. */
  events: Readonly<Record<number, readonly DayEvent[]>>
}

const byTime = (a: DayEvent, b: DayEvent) =>
  (a.start ?? -1) - (b.start ?? -1) ||
  (a.end ?? -1) - (b.end ?? -1) ||
  a.title.localeCompare(b.title)

/**
 * The month `now` falls in on `timeZone`'s clock, with `calendar`'s events on each of its days; a
 * month with no events while there is no calendar. An event on several days is on each of them.
 */
export function calendarMonth(
  calendar: Calendar | null,
  now: Date,
  timeZone: string,
): CalendarMonth {
  // A date whose UTC fields are the zone's reading of `now`.
  const today = new Date(wallMinutes(now, timeZone) * 60_000)
  const year = today.getUTCFullYear()
  const month = today.getUTCMonth()
  const first = Date.UTC(year, month, 1) / 60_000
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const events: Record<number, DayEvent[]> = {}
  for (const event of calendar?.occurrences(first, first + days * 1440, timeZone) ?? []) {
    const end = event.end > event.start ? event.end : event.start + 1
    for (let day = Math.max(1, Math.floor((event.start - first) / 1440) + 1); day <= days; day++) {
      const midnight = first + (day - 1) * 1440
      if (midnight >= end) break
      const shown = event.allDay
        ? { title: event.title, start: null, end: null }
        : {
            title: event.title,
            start: Math.max(event.start - midnight, 0),
            end: Math.min(event.end - midnight, 1440),
          }
      events[day] = [...(events[day] ?? []), shown]
    }
  }
  for (const list of Object.values(events)) list.sort(byTime)
  const name = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(today)
  return {
    year,
    month: name({ month: 'long' }),
    firstWeekday: new Date(first * 60_000).getUTCDay(),
    days,
    today: today.getUTCDate(),
    weekday: name({ weekday: 'long' }),
    date: name({ month: 'long', day: 'numeric', year: 'numeric' }),
    events,
  }
}
