import { describe, expect, it } from 'vitest'
import { clockFace, dayLabel, zoneDifference } from '../src/time.ts'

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
