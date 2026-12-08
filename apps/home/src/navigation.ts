import type { Input } from '@studio/bridge'
import { boardIcons, homeGrid } from '@studio/ui'

/** Board icon indices by grid row: rows of 4, 5 and 4, in the board's order (plan p. 12). */
export const gridRows: readonly (readonly number[])[] = (() => {
  let next = 0
  return homeGrid.rows.map((row) => row.xs.map(() => next++))
})()

export interface HomeState {
  /** Index into boardIcons; null until the first move, because the board at rest shows no focus. */
  focus: number | null
  /** The open app's id; null while the home view shows. */
  open: string | null
}

export const initialState: HomeState = { focus: null, open: null }

/**
 * The app each board icon opens: an app whose manifest label equals the icon's label. Icons with no
 * such app open nothing. Which app "Gallery" is waits for the first-page lineup, a pick the plan
 * leaves open (p. 2).
 */
export function iconAppIds(apps: ReadonlyArray<{ manifest: { id: string; label: string } }>) {
  return boardIcons.map(
    (icon) => apps.find((app) => app.manifest.label === icon.label)?.manifest.id ?? null,
  )
}

/**
 * One step of the home view, driven only by the phone remote (plan p. 13: no touch). Arrows move
 * the focus within the board's rows; up and down keep the column index, clamped to the row they
 * move to. A vertical move and its reverse therefore come back to the same icon, except from the
 * middle row's fifth icon, whose column the outer rows lack. Select opens the focused icon's app;
 * Back and Home close it. Open Closet, the remote board's one app button, opens Closet. Play or
 * pause, Voice and volume wait for the phases that define them.
 */
export function step(
  state: HomeState,
  input: Input,
  iconApps: readonly (string | null)[],
  appIds: ReadonlySet<string>,
): HomeState {
  if (input.action === 'openApp')
    return appIds.has(input.app) ? { ...state, open: input.app } : state
  if (state.open !== null) {
    return input.action === 'back' || input.action === 'home' ? { ...state, open: null } : state
  }
  switch (input.action) {
    case 'up':
    case 'down':
    case 'left':
    case 'right':
      return { ...state, focus: move(state.focus, input.action) }
    case 'select': {
      const app = state.focus === null ? null : (iconApps[state.focus] ?? null)
      return app === null ? state : { ...state, open: app }
    }
    default:
      return state
  }
}

function move(focus: number | null, direction: 'up' | 'down' | 'left' | 'right'): number {
  if (focus === null) return 0
  const row = gridRows.findIndex((indices) => indices.includes(focus))
  const col = gridRows[row]?.indexOf(focus) ?? 0
  const targetRow = direction === 'up' ? row - 1 : direction === 'down' ? row + 1 : row
  const target = gridRows[targetRow]
  if (!target) return focus
  const targetCol =
    direction === 'left'
      ? col - 1
      : direction === 'right'
        ? col + 1
        : Math.min(col, target.length - 1)
  return target[targetCol] ?? focus
}
