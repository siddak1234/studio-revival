import type { Input } from '@studio/bridge'
import { actions, categories, palette, sizes } from './board.ts'

/** The board's rows of controls, top to bottom. */
export const rows = ['categories', 'items', 'colors', 'sizes', 'actions'] as const
export type Row = (typeof rows)[number]

/** One control: its row, and its place in that row, from the left. */
export interface Focus {
  row: Row
  index: number
}

export interface ClosetState {
  /** The board's own state (its Component's `state`): the picked category, item, colour and size. */
  cat: number
  item: number
  color: number
  size: number
  /** The focused control; null until the first arrow, because the board at rest shows no focus. */
  focus: Focus | null
}

/** The board's initial state: Dresses, Wrap Dress, Black and M, with no focus. */
export const initialState: ClosetState = { cat: 0, item: 0, color: 0, size: 2, focus: null }

/** `list[index]`, which must exist. */
export function at<T>(list: readonly T[], index: number): T {
  const value = list[index]
  if (value === undefined) throw new RangeError(`no entry ${index} in a list of ${list.length}`)
  return value
}

/** How many controls `row` holds at `state` (the items row holds the picked category's items). */
export function rowLength(state: ClosetState, row: Row): number {
  switch (row) {
    case 'categories':
      return categories.length
    case 'items':
      return at(categories, state.cat).items.length
    case 'colors':
      return palette.length
    case 'sizes':
      return sizes.length
    case 'actions':
      return actions.length
  }
}

/**
 * One step of Closet, driven only by the phone remote (plan p. 13: no touch), as the shell passes
 * it input (AppProps.onInput). The first arrow shows the focus on the first category; after that,
 * left and right move within a row and stop at its ends, and up and down move between the rows,
 * keeping the index, clamped to the row they move to, as the home view does. Select picks what is
 * focused, as the board's pick() does: a category also takes its first item. Bring It to Me and
 * Order do nothing yet (decision 21). Every other input leaves the state as it is.
 */
export function step(state: ClosetState, input: Input): ClosetState {
  switch (input.action) {
    case 'up':
    case 'down':
    case 'left':
    case 'right': {
      const focus = move(state, input.action)
      return focus === state.focus ? state : { ...state, focus }
    }
    case 'select':
      return state.focus === null ? state : pick(state, state.focus)
    default:
      return state
  }
}

function move(state: ClosetState, direction: 'up' | 'down' | 'left' | 'right'): Focus {
  const { focus } = state
  if (focus === null) return { row: rows[0], index: 0 }
  if (direction === 'left') return focus.index > 0 ? { ...focus, index: focus.index - 1 } : focus
  if (direction === 'right') {
    return focus.index < rowLength(state, focus.row) - 1
      ? { ...focus, index: focus.index + 1 }
      : focus
  }
  const target = rows[rows.indexOf(focus.row) + (direction === 'up' ? -1 : 1)]
  if (target === undefined) return focus
  return { row: target, index: Math.min(focus.index, rowLength(state, target) - 1) }
}

/** The board's pick() for the focused control. */
function pick(state: ClosetState, focus: Focus): ClosetState {
  switch (focus.row) {
    case 'categories':
      return { ...state, cat: focus.index, item: 0 }
    case 'items':
      return { ...state, item: focus.index }
    case 'colors':
      return { ...state, color: focus.index }
    case 'sizes':
      return { ...state, size: focus.index }
    case 'actions':
      return state
  }
}
