import { describe, expect, it } from 'vitest'
import { linkForm } from '../src/calendar-link.ts'

const google =
  'https://calendar.google.com/calendar/ical/someone%40gmail.com/private-0123/basic.ics'

describe('the calendar link field', () => {
  it('saves a link the mirror takes, pasted with spaces around it, once connected', () => {
    expect(linkForm(` ${google}\n`, true, null)).toEqual({
      link: google,
      canSave: true,
      canRemove: true,
      status: null,
    })
    expect(linkForm('webcal://p01-caldav.icloud.com/published/2/abc', true, null).canSave).toBe(
      true,
    )
    expect(linkForm(google, false, null)).toMatchObject({ canSave: false, canRemove: false })
  })

  it('says why it will not save a link the mirror would not take, and saves nothing empty', () => {
    expect(linkForm('calendar.google.com/basic.ics', true, null)).toMatchObject({
      canSave: false,
      status: 'That is not a calendar link: it starts with https:// or webcal://.',
    })
    expect(linkForm('   ', true, null)).toMatchObject({ canSave: false, status: null })
  })

  it('says what it sent', () => {
    expect(linkForm('', true, 'link').status).toBe(
      "Sent to the mirror. Its Calendar shows this calendar's events now.",
    )
    expect(linkForm('', true, 'removal').status).toBe('The mirror no longer has a calendar link.')
  })
})
