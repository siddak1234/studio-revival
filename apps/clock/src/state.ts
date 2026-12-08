/**
 * The Clock app's state and what each phone-remote input does to it: a pure function of the state,
 * the input and the time, so every rule here is tested without a screen.
 *
 * Focus starts on the tab bar (the ornament), where up and down change tab, as on the other apps.
 * On the Timer tab, right moves into the tab's controls and left walks back out to the tab bar;
 * up and down turn the wheel column in focus, and select presses what is in focus.
 */
export const clockTabs = ['Time', 'Timer'] as const
export type ClockTab = (typeof clockTabs)[number]

export type Timer =
  | { phase: 'set'; hours: number; minutes: number; seconds: number }
  | { phase: 'running'; total: number; endsAt: number }
  | { phase: 'paused'; total: number; remaining: number }
  | { phase: 'done'; total: number }

/** The presets row's durations, in minutes. */
export const PRESETS = [1, 5, 10, 15] as const

export type Control =
  | 'hours'
  | 'minutes'
  | 'seconds'
  | 'start'
  | `preset-${number}`
  | `recent-${number}`
  | 'pause'
  | 'resume'
  | 'cancel'
  | 'stop'

export interface ClockState {
  tab: ClockTab
  focus: 'tabs' | Control
  timer: Timer
  /** Durations started, in seconds, newest first: the three Recents. */
  recents: number[]
}

export const initialClock: ClockState = {
  tab: 'Time',
  focus: 'tabs',
  timer: { phase: 'set', hours: 0, minutes: 5, seconds: 0 },
  recents: [],
}

/** The controls of the Timer tab, left to right, for the timer's phase. */
export function controls(state: ClockState): Control[] {
  switch (state.timer.phase) {
    case 'set':
      return [
        'hours',
        'minutes',
        'seconds',
        'start',
        ...PRESETS.map((_, index) => `preset-${index}` as const),
        ...state.recents.map((_, index) => `recent-${index}` as const),
      ]
    case 'running':
      return ['cancel', 'pause']
    case 'paused':
      return ['cancel', 'resume']
    case 'done':
      return ['stop']
  }
}

const limits = { hours: 23, minutes: 59, seconds: 59 } as const

function turn(timer: Timer, column: 'hours' | 'minutes' | 'seconds', by: number): Timer {
  if (timer.phase !== 'set') return timer
  const size = limits[column] + 1
  return { ...timer, [column]: (((timer[column] + by) % size) + size) % size }
}

function start(state: ClockState, total: number, now: number, focus: Control): ClockState {
  if (total <= 0) return state
  const recents = [total, ...state.recents.filter((seconds) => seconds !== total)].slice(0, 3)
  return {
    ...state,
    focus,
    timer: { phase: 'running', total, endsAt: now + total * 1000 },
    recents,
  }
}

/** The set phase again, its wheel on the duration that ran. */
function reset(state: ClockState, total: number): ClockState {
  const timer: Timer = {
    phase: 'set',
    hours: Math.floor(total / 3600),
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  }
  return { ...state, focus: 'start', timer }
}

function press(state: ClockState, control: Control, now: number): ClockState {
  const { timer } = state
  if (control === 'start' && timer.phase === 'set') {
    return start(state, timer.hours * 3600 + timer.minutes * 60 + timer.seconds, now, 'pause')
  }
  const preset = /^preset-(\d+)$/.exec(control)?.[1]
  if (preset !== undefined && timer.phase === 'set') {
    return start(state, (PRESETS[Number(preset)] ?? 0) * 60, now, 'pause')
  }
  const recent = /^recent-(\d+)$/.exec(control)?.[1]
  if (recent !== undefined && timer.phase === 'set') {
    return start(state, state.recents[Number(recent)] ?? 0, now, 'pause')
  }
  if (control === 'pause' && timer.phase === 'running') {
    const remaining = Math.max(0, timer.endsAt - now)
    return { ...state, focus: 'resume', timer: { phase: 'paused', total: timer.total, remaining } }
  }
  if (control === 'resume' && timer.phase === 'paused') {
    const running: Timer = { phase: 'running', total: timer.total, endsAt: now + timer.remaining }
    return { ...state, focus: 'pause', timer: running }
  }
  if ((control === 'cancel' || control === 'stop') && timer.phase !== 'set') {
    return reset(state, timer.total)
  }
  return state
}

export type ClockEvent =
  | { type: 'input'; action: string; now: number }
  | { type: 'tick'; now: number }

export function clockStep(state: ClockState, event: ClockEvent): ClockState {
  const { timer } = state
  if (event.type === 'tick') {
    return timer.phase === 'running' && event.now >= timer.endsAt
      ? {
          ...state,
          focus: state.focus === 'tabs' ? 'tabs' : 'stop',
          timer: { phase: 'done', total: timer.total },
        }
      : state
  }
  const { action, now } = event
  if (state.focus === 'tabs') {
    const at = clockTabs.indexOf(state.tab)
    if (action === 'down' || action === 'up') {
      const tab =
        clockTabs[Math.max(0, Math.min(clockTabs.length - 1, at + (action === 'down' ? 1 : -1)))]
      return tab === undefined ? state : { ...state, tab }
    }
    if (action === 'right' && state.tab === 'Timer') {
      return { ...state, focus: controls(state)[0] ?? 'tabs' }
    }
    return state
  }
  const list = controls(state)
  // A control that left with its phase (the timer ended under it) gives way to the phase's first.
  const at = Math.max(0, list.indexOf(state.focus))
  const focused = list[at]
  if (focused === undefined) return state
  switch (action) {
    case 'left':
      return { ...state, focus: at === 0 ? 'tabs' : (list[at - 1] ?? 'tabs') }
    case 'right':
      return { ...state, focus: list[at + 1] ?? focused }
    case 'up':
    case 'down':
      if (focused === 'hours' || focused === 'minutes' || focused === 'seconds') {
        return { ...state, focus: focused, timer: turn(timer, focused, action === 'up' ? 1 : -1) }
      }
      return state
    case 'select':
      return press({ ...state, focus: focused }, focused, now)
    default:
      return state
  }
}

/** "4:00" or "1:02:03": a duration in seconds as a timer shows it. */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor(seconds / 60) % 60
  const s = String(seconds % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Seconds left on the timer at `now`. */
export function remaining(timer: Timer, now: number): number {
  switch (timer.phase) {
    case 'set':
      return timer.hours * 3600 + timer.minutes * 60 + timer.seconds
    case 'running':
      return Math.max(0, (timer.endsAt - now) / 1000)
    case 'paused':
      return timer.remaining / 1000
    case 'done':
      return 0
  }
}
