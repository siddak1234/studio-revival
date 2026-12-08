import type { Input } from '@studio/bridge'

/** The library's grid: three photos a row, as the iPhone's Photos sets its grid. */
export const COLUMNS = 3

/**
 * Where the focus goes in a grid of `count` photos after `action`. None at rest, as the board
 * draws it; the first arrow focuses the first photo. Down from a row above a shorter last row
 * goes to the last photo; a move past the grid's edge stays where it is.
 */
export function moveFocus(focus: number | null, action: Input['action'], count: number) {
  if (count === 0) return null
  const arrows = ['up', 'down', 'left', 'right']
  if (focus === null) return arrows.includes(action) ? 0 : null
  const step: Record<string, number> = { left: -1, right: 1, up: -COLUMNS, down: COLUMNS }
  const next = focus + (step[action] ?? 0)
  if (next >= 0 && next < count) return next
  const lastRow = Math.floor((count - 1) / COLUMNS)
  if (action === 'down' && Math.floor(focus / COLUMNS) < lastRow) return count - 1
  return focus
}

/**
 * The first row the grid shows, as little moved from `current` as keeps the focused row among the
 * `shown` rows that fit, and the grid's last row no higher than the window's bottom.
 */
export function firstRow(focus: number | null, current: number, count: number, shown: number) {
  const rows = Math.ceil(count / COLUMNS)
  const latest = Math.max(0, rows - shown)
  let first = Math.min(Math.max(current, 0), latest)
  if (focus !== null) {
    const row = Math.floor(focus / COLUMNS)
    if (row < first) first = row
    if (row >= first + shown) first = row - shown + 1
  }
  return Math.min(first, latest)
}

/** The photos whose thumbnails to have ready: the rows shown, and a row either side. */
export function rowsToLoad(first: number, shown: number, count: number) {
  const start = Math.max(0, (first - 1) * COLUMNS)
  const end = Math.min(count, (first + shown + 1) * COLUMNS)
  return { start, end }
}

/** Where the remote's input has the app: the grid's focus and scroll, and the photo open, if any. */
export interface Browse {
  focus: number | null
  first: number
  /** The open photo's id; null in the library. */
  viewing: string | null
  /** In the viewer, whether the focus is on Share. */
  share: boolean
}

export const atRest: Browse = { focus: null, first: 0, viewing: null, share: false }

/**
 * The next state after `action`, over the photos `ids`, newest first, with `shown` rows fitting:
 * and the id of a photo to send to the phone, when Select presses Share. In the library the
 * arrows move the focus and Select opens the photo focused, or the first. In the viewer left and
 * right go to the photo beside, down focuses Share and up leaves it, and Select presses Share or,
 * with Share not focused, goes back to the library, focused on that photo.
 */
export function browse(state: Browse, action: string, ids: readonly string[], shown: number) {
  const done = (next: Browse, send: string | null = null) => ({ next, send })
  if (state.viewing === null) {
    if (action === 'select') {
      const id = ids[state.focus ?? 0]
      return done(id === undefined ? state : { ...state, viewing: id, share: false })
    }
    const focus = moveFocus(state.focus, action as Parameters<typeof moveFocus>[1], ids.length)
    return done({ ...state, focus, first: firstRow(focus, state.first, ids.length, shown) })
  }
  const at = ids.indexOf(state.viewing)
  switch (action) {
    case 'left':
    case 'right': {
      const id = ids[at + (action === 'left' ? -1 : 1)]
      return done(id === undefined ? state : { ...state, viewing: id, share: false })
    }
    case 'down':
      return done({ ...state, share: true })
    case 'up':
      return done({ ...state, share: false })
    case 'select': {
      if (state.share) return done(state, state.viewing)
      const focus = at === -1 ? state.focus : at
      return done({
        focus,
        first: firstRow(focus, state.first, ids.length, shown),
        viewing: null,
        share: false,
      })
    }
    default:
      return done(state)
  }
}
