import { describe, expect, it } from 'vitest'
import {
  clockFace,
  dayLabel,
  isTimeZone,
  wallMinutes,
  zoneDifference,
  zonedInstant,
} from '../src/time.ts'

// 9:41 AM in Cupertino on Tuesday, December 8, 2026.
const at = new Date('2026-12-08T17:41:00Z')

describe('the clock', () => {
  it('reads the time and the date in a time zone', () => {
    expect(clockFace(at, 'America/Los_Angeles')).toEqual({
      time: '9:41',
      period: 'AM',
      date: 'Tuesday, December 8',
    })
    expect(clockFace(at, 'Asia/Tokyo')).toEqual({
      time: '2:41',
      period: 'AM',
      date: 'Wednesday, December 9',
    })
  })

  it("says how far a zone's clock is ahead, and which day it is there", () => {
    const home = 'America/Los_Angeles'
    expect(zoneDifference(at, 'America/New_York', home)).toBe(3)
    expect(zoneDifference(at, 'Europe/London', home)).toBe(8)
    expect(zoneDifference(at, 'Asia/Kolkata', home)).toBe(13.5)
    expect(zoneDifference(at, 'Pacific/Honolulu', home)).toBe(-2)
    expect(dayLabel(at, 'Europe/London', home)).toBe('Today')
    expect(dayLabel(at, 'Asia/Tokyo', home)).toBe('Tomorrow')
    expect(dayLabel(new Date('2026-12-08T09:00:00Z'), 'Pacific/Honolulu', 'Europe/London')).toBe(
      'Yesterday',
    )
  })
})

describe('readings and instants', () => {
  const reading = (iso: string) => Date.parse(`${iso}Z`) / 60_000

  it("reads an instant on a zone's clock, and finds the instant of a reading", () => {
    expect(wallMinutes(at, 'America/Chicago')).toBe(reading('2026-12-08T11:41'))
    expect(zonedInstant(reading('2026-12-08T11:41'), 'America/Chicago')).toEqual(at)
    expect(zonedInstant(reading('2026-12-09T03:11'), 'Asia/Kolkata')).toEqual(
      new Date('2026-12-08T21:41:00Z'),
    )
  })

  it('reads a time the clocks repeat as its earlier instant, and one they skip an hour on', () => {
    // Chicago's clocks go back from 2:00 to 1:00 on November 1, 2026, and on from 2:00 to 3:00 on
    // March 8.
    expect(zonedInstant(reading('2026-11-01T01:30'), 'America/Chicago')).toEqual(
      new Date('2026-11-01T06:30:00Z'),
    )
    expect(zonedInstant(reading('2026-03-08T02:30'), 'America/Chicago')).toEqual(
      new Date('2026-03-08T08:30:00Z'),
    )
  })

  it('knows the time zones this engine knows', () => {
    expect(isTimeZone('America/Chicago')).toBe(true)
    expect(isTimeZone('Mars/Olympus_Mons')).toBe(false)
    expect(isTimeZone('')).toBe(false)
  })
})
