import { describe, expect, it } from 'vitest'
import {
  type ClockState,
  clockStep,
  controls,
  formatDuration,
  initialClock,
  remaining,
} from '../src/state.ts'

/** The state after the remote's `actions`, all at `now`. */
const press = (state: ClockState, now: number, ...actions: string[]) =>
  actions.reduce((next, action) => clockStep(next, { type: 'input', action, now }), state)
const tick = (state: ClockState, now: number) => clockStep(state, { type: 'tick', now })
/** The Timer tab with the focus on its hours column. */
const onHours = press(initialClock, 0, 'down', 'right')

describe('the tab bar', () => {
  it('has the focus at opening; up and down change tab, stopping at the ends', () => {
    expect(initialClock.focus).toBe('tabs')
    expect(press(initialClock, 0, 'down').tab).toBe('Timer')
    expect(press(initialClock, 0, 'down', 'down').tab).toBe('Timer')
    expect(press(initialClock, 0, 'down', 'up', 'up').tab).toBe('Time')
  })

  it('lets right into the Timer tab; the Time tab has nothing to move into', () => {
    expect(press(initialClock, 0, 'right').focus).toBe('tabs')
    expect(onHours.focus).toBe('hours')
  })
})

describe('setting a timer', () => {
  it('turns the column in focus, wrapping at its ends', () => {
    expect(press(onHours, 0, 'up').timer).toMatchObject({ hours: 1 })
    expect(press(onHours, 0, 'down').timer).toMatchObject({ hours: 23 })
    expect(press(onHours, 0, 'right', 'down').timer).toMatchObject({ minutes: 4 })
    expect(press(onHours, 0, 'right', 'right', 'down').timer).toMatchObject({ seconds: 59 })
  })

  it('walks right through start, the presets and the recents, stopping at the last; left leaves', () => {
    expect(controls(onHours)).toEqual([
      'hours',
      'minutes',
      'seconds',
      'start',
      'preset-0',
      'preset-1',
      'preset-2',
      'preset-3',
    ])
    expect(press(onHours, 0, 'right', 'right', 'right').focus).toBe('start')
    expect(press(onHours, 0, ...Array(9).fill('right')).focus).toBe('preset-3')
    expect(press(onHours, 0, 'left').focus).toBe('tabs')
  })

  it('starts nothing at zero', () => {
    const zero = press(
      onHours,
      0,
      'right',
      'down',
      'down',
      'down',
      'down',
      'down',
      'right',
      'right',
      'select',
    )
    expect(zero.timer).toEqual({ phase: 'set', hours: 0, minutes: 0, seconds: 0 })
  })
})

describe('running a timer', () => {
  const started = press(onHours, 1000, 'right', 'right', 'right', 'select')

  it('runs the duration set, keeps it in Recents, and puts the focus on Pause', () => {
    expect(started.timer).toEqual({ phase: 'running', total: 300, endsAt: 301000 })
    expect(started.focus).toBe('pause')
    expect(started.recents).toEqual([300])
    expect(remaining(started.timer, 61000)).toBe(240)
  })

  it('pauses and resumes where it was', () => {
    const paused = press(started, 61000, 'select')
    expect(paused.timer).toEqual({ phase: 'paused', total: 300, remaining: 240000 })
    expect(paused.focus).toBe('resume')
    const resumed = press(paused, 100000, 'select')
    expect(resumed.timer).toEqual({ phase: 'running', total: 300, endsAt: 340000 })
  })

  it('ends at its time, then Stop sets it again to the duration that ran', () => {
    expect(tick(started, 300999).timer.phase).toBe('running')
    const done = tick(started, 301000)
    expect(done.timer).toEqual({ phase: 'done', total: 300 })
    expect(done.focus).toBe('stop')
    const stopped = press(done, 301000, 'select')
    expect(stopped.timer).toEqual({ phase: 'set', hours: 0, minutes: 5, seconds: 0 })
    expect(stopped.focus).toBe('start')
  })

  it('is cancelled from Cancel, left of Pause', () => {
    const cancelled = press(started, 2000, 'left', 'select')
    expect(cancelled.timer).toEqual({ phase: 'set', hours: 0, minutes: 5, seconds: 0 })
  })

  it('starts a preset, and keeps the three newest durations, each once', () => {
    const preset = press(onHours, 0, 'right', 'right', 'right', 'right', 'select')
    expect(preset.timer).toMatchObject({ phase: 'running', total: 60 })
    let state = started
    for (const preset of [3, 2, 1, 3]) {
      state = press(
        press(state, 0, 'left', 'select'),
        0,
        ...Array(preset + 1).fill('right'),
        'select',
      )
    }
    expect(state.recents).toEqual([900, 300, 600])
  })
})

describe('formatDuration', () => {
  it('writes minutes and seconds, and hours when there are any', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(59.2)).toBe('1:00')
    expect(formatDuration(240)).toBe('4:00')
    expect(formatDuration(3723)).toBe('1:02:03')
  })
})
