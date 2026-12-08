import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { type City, Clock } from '../src/Clock.tsx'
import { type ClockState, initialClock } from '../src/state.ts'

const here = { time: '9:41', period: 'AM', date: 'Tuesday, December 8' }
const cities: City[] = [
  { name: 'Cupertino', offset: 'Today, +0HRS', face: here },
  { name: 'London', offset: 'Today, +8HRS', face: { time: '5:41', period: 'PM', date: '' } },
]
const render = (state: ClockState, left = 300) =>
  renderToStaticMarkup(<Clock state={state} here={here} cities={cities} left={left} />)
const ring = 'outline:4px solid rgba(255,255,255,.92)'

describe('Clock', () => {
  it('shows the time, the date and the world clock, the tab bar in focus', () => {
    const html = render(initialClock)
    for (const text of ['Clock', '9:41', 'Tuesday, December 8', 'World Clock', 'London', '+8HRS']) {
      expect(html).toContain(text)
    }
    expect(html.match(/<li aria-label="Time"[^>]*>/)?.[0]).toContain(ring)
  })

  it('draws the focus ring on the wheel column in focus', () => {
    const html = render({ ...initialClock, tab: 'Timer', focus: 'minutes' })
    expect(html.split(ring)).toHaveLength(2)
    expect(html).toContain('The timers you start appear here.')
  })

  it('counts down with Cancel and Pause, then says time is up with Stop', () => {
    const running = render(
      {
        ...initialClock,
        tab: 'Timer',
        focus: 'pause',
        timer: { phase: 'running', total: 300, endsAt: 0 },
      },
      240,
    )
    for (const text of ['4:00', 'of 5:00', 'Cancel', 'Pause']) expect(running).toContain(text)
    const done = render(
      { ...initialClock, tab: 'Timer', focus: 'stop', timer: { phase: 'done', total: 300 } },
      0,
    )
    for (const text of ['0:00', 'Time’s up', 'Stop']) expect(done).toContain(text)
  })
})
