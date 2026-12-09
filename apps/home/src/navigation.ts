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
  /**
   * How many times an app has been opened. The shell draws the open app under this number, so each
   * opening starts the app afresh, even when a close and the next opening reach React in one render.
   */
  opened: number
}

export const initialState: HomeState = { focus: null, open: null, opened: 0 }

/** `state` with `app` open: a new opening, unless `app` is open already. */
function withOpen(state: HomeState, app: string): HomeState {
  return state.open === app ? state : { ...state, open: app, opened: state.opened + 1 }
}

/**
 * The state the shell starts in: the home view at rest, or the app `open` names if one has that id.
 * main.tsx takes `open` from the page's `?open=`, which is how the Closet visual test opens Closet.
 */
export function startState(open: string | null, appIds: ReadonlySet<string>): HomeState {
  return open !== null && appIds.has(open) ? withOpen(initialState, open) : initialState
}

/**
 * The inputs the open app gets: the arrows and Select, which Closet's board needs. The shell keeps
 * the rest: Back and Home close the app, Open Closet opens Closet, the volume buttons move the
 * speaker (Shell.tsx, beside this state), and Play or pause and Voice do nothing yet: Voice waits
 * for its recognizer (decision 18), and Play or pause for something to play.
 */
const appInputs: ReadonlySet<Input['action']> = new Set(['up', 'down', 'left', 'right', 'select'])

/**
 * Whether `input` goes to the open app (AppProps.onInput in @studio/bridge) rather than to the
 * shell's `step`: the arrows and Select, while an app is open.
 */
export function forApp(state: HomeState, input: Input): boolean {
  return state.open !== null && appInputs.has(input.action)
}

/** Closes `app` if it is the open app: the shell does this when the app fails (AppBoundary). */
export function closeApp(state: HomeState, app: string): HomeState {
  return state.open === app ? { ...state, open: null } : state
}

/**
 * The app each board icon opens: an app whose manifest label equals the icon's label. Icons with no
 * such app open nothing. Gallery opens Photos, whose manifest is labelled Gallery (the first-page
 * lineup, the owner's pick of 2026-12-08).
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
 * Back and Home close it. Open Closet, the remote board's one app button, opens Closet. While an
 * app is open, the inputs `forApp` gives it leave this state as it is. The volume buttons move the
 * speaker, which this state does not hold (Shell.tsx); Play or pause and Voice do nothing yet.
 */
export function step(
  state: HomeState,
  input: Input,
  iconApps: readonly (string | null)[],
  appIds: ReadonlySet<string>,
): HomeState {
  if (input.action === 'openApp') return appIds.has(input.app) ? withOpen(state, input.app) : state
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
      return app === null ? state : withOpen(state, app)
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
