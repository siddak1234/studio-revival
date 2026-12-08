import { describe, expect, it } from 'vitest'
import { atRest, type Browse, browse, firstRow, moveFocus, rowsToLoad } from '../src/library.ts'
import { libraryDate, photoDay, photoTime } from '../src/when.ts'

describe('the grid', () => {
  it('focuses nothing at rest, and the first photo at the first arrow', () => {
    expect(moveFocus(null, 'select', 18)).toBeNull()
    expect(moveFocus(null, 'down', 18)).toBe(0)
    expect(moveFocus(null, 'right', 0)).toBeNull()
  })

  it('moves by a photo across and by a row up and down, and stays at the edges', () => {
    expect(moveFocus(0, 'right', 18)).toBe(1)
    expect(moveFocus(2, 'right', 18)).toBe(3)
    expect(moveFocus(4, 'up', 18)).toBe(1)
    expect(moveFocus(1, 'up', 18)).toBe(1)
    expect(moveFocus(0, 'left', 18)).toBe(0)
    expect(moveFocus(16, 'down', 18)).toBe(16)
    // Down to a shorter last row lands on its last photo.
    expect(moveFocus(5, 'down', 7)).toBe(6)
    expect(moveFocus(6, 'down', 7)).toBe(6)
  })

  it('scrolls just enough to keep the focused row among the rows shown', () => {
    expect(firstRow(null, 0, 18, 5)).toBe(0)
    expect(firstRow(14, 0, 18, 5)).toBe(0)
    expect(firstRow(15, 0, 18, 5)).toBe(1)
    expect(firstRow(3, 1, 18, 5)).toBe(1)
    expect(firstRow(0, 1, 18, 5)).toBe(0)
    // The last row stays at the window's bottom, and a short grid does not scroll.
    expect(firstRow(null, 9, 18, 5)).toBe(1)
    expect(firstRow(5, 3, 6, 5)).toBe(0)
  })

  it('loads the thumbnails of the rows shown and a row either side', () => {
    expect(rowsToLoad(0, 5, 100)).toEqual({ start: 0, end: 18 })
    expect(rowsToLoad(4, 5, 100)).toEqual({ start: 9, end: 30 })
    expect(rowsToLoad(4, 5, 20)).toEqual({ start: 9, end: 20 })
  })
})

describe('the dates the viewer shows', () => {
  // 9:41 AM in Cupertino on Tuesday, December 8, 2026.
  const now = new Date('2026-12-08T17:41:00Z')
  const zone = 'America/Los_Angeles'

  it("says Today, Yesterday, a weekday or the date, by the place's own clock", () => {
    expect(photoDay('2026-12-08T17:41:00Z', now, zone)).toBe('Today')
    // Still the 7th in Cupertino at 2 AM UTC on the 8th.
    expect(photoDay('2026-12-08T02:00:00Z', now, zone)).toBe('Yesterday')
    expect(photoDay('2026-12-04T20:00:00Z', now, zone)).toBe('Friday')
    expect(photoDay('2026-11-30T20:00:00Z', now, zone)).toBe('November 30, 2026')
  })

  it('writes the time and the library date as iOS does', () => {
    expect(photoTime('2026-12-08T17:41:00Z', zone)).toBe('9:41 AM')
    expect(libraryDate('2026-12-08T17:41:00Z', zone)).toBe('Dec 8, 2026')
  })
})

describe('browsing', () => {
  const ids = Array.from({ length: 18 }, (_, i) => String(i + 1))
  const step = (state: Browse, ...actions: string[]) =>
    actions.reduce((s, action) => browse(s, action, ids, 5).next, state)

  it('opens the photo focused, or the first, and goes back to it in the grid', () => {
    expect(step(atRest, 'select')).toMatchObject({ viewing: '1', share: false })
    // The first arrow focuses the first photo; the next moves from it.
    const opened = step(atRest, 'down', 'down', 'right', 'select')
    expect(opened).toMatchObject({ viewing: '5' })
    expect(step(opened, 'right', 'right', 'select')).toMatchObject({
      viewing: null,
      focus: 6,
      first: 0,
    })
  })

  it('goes from photo to photo, and stops at the first and the last', () => {
    expect(step(atRest, 'select', 'left')).toMatchObject({ viewing: '1' })
    expect(step({ ...atRest, viewing: '18' }, 'right')).toMatchObject({ viewing: '18' })
  })

  it('sends the open photo when Select presses Share, and leaves Share on up', () => {
    const onShare = step(atRest, 'select', 'right', 'down')
    expect(onShare).toMatchObject({ viewing: '2', share: true })
    expect(browse(onShare, 'select', ids, 5)).toEqual({ next: onShare, send: '2' })
    expect(step(onShare, 'up')).toMatchObject({ share: false })
    // A move to another photo leaves Share too.
    expect(step(onShare, 'left')).toMatchObject({ viewing: '1', share: false })
  })

  it('does nothing in an empty library', () => {
    for (const action of ['select', 'down', 'right']) {
      expect(browse(atRest, action, [], 5)).toEqual({ next: atRest, send: null })
    }
  })
})
