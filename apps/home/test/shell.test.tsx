import type { AppProps, Input } from '@studio/bridge'
import { boardIcons } from '@studio/ui'
import { renderToStaticMarkup } from 'react-dom/server'
import { prerender } from 'react-dom/static'
import { describe, expect, it } from 'vitest'
import { AppBoundary } from '../src/AppBoundary.tsx'
import {
  closeApp,
  forApp,
  gridRows,
  type HomeState,
  iconAppIds,
  initialState,
  startState,
  step,
} from '../src/navigation.ts'
import Shell, { type ShellApp } from '../src/Shell.tsx'

const placeholder = () => Promise.resolve({ default: () => null })
const apps: ShellApp[] = [
  { manifest: { id: 'calendar', label: 'Calendar' }, load: placeholder },
  { manifest: { id: 'clock', label: 'Clock' }, load: placeholder },
  { manifest: { id: 'closet', label: 'Closet' }, load: placeholder },
  { manifest: { id: 'photos', label: 'Photos' }, load: placeholder },
  { manifest: { id: 'weather', label: 'Weather' }, load: placeholder },
]
const iconApps = iconAppIds(apps)
const appIds = new Set(apps.map((app) => app.manifest.id))
const run = (inputs: Input[], from: HomeState = initialState) =>
  inputs.reduce((state, input) => step(state, input, iconApps, appIds), from)
const at = (label: string) => boardIcons.findIndex((icon) => icon.label === label)

describe('home view grid', () => {
  it('has the board rows of 4, 5 and 4 over all 13 board icons', () => {
    expect(gridRows.map((row) => row.length)).toEqual([4, 5, 4])
    expect(gridRows.flat()).toEqual(boardIcons.map((_, index) => index))
  })

  it('opens apps from icons whose label matches a manifest, and leaves the rest unmapped', () => {
    const mapped = boardIcons.flatMap((icon, index) => (iconApps[index] ? [icon.label] : []))
    expect(mapped).toEqual(['Weather', 'Clock', 'Closet', 'Calendar'])
  })
})

describe('remote navigation', () => {
  it('shows no focus until the first move, like the board at rest', () => {
    expect(run([]).focus).toBeNull()
    expect(run([{ action: 'select' }])).toEqual(initialState)
    // The first arrow, whichever it is, shows the focus on the first icon, Gallery.
    for (const action of ['up', 'down', 'left', 'right'] as const) {
      expect(run([{ action }]).focus, action).toBe(at('Gallery'))
    }
  })

  it('moves within a row and stops at its ends', () => {
    expect(run([{ action: 'right' }, { action: 'left' }, { action: 'left' }]).focus).toBe(0)
    const end = run([{ action: 'right' }, ...Array(6).fill({ action: 'right' })])
    expect(end.focus).toBe(3)
  })

  it('keeps the column index between rows, so a move and its reverse come back', () => {
    const down = run([{ action: 'right' }, { action: 'right' }, { action: 'down' }])
    expect(down.focus).toBe(gridRows[1]?.[1])
    expect(run([{ action: 'up' }], down).focus).toBe(1)
    expect(run([{ action: 'up' }], { ...initialState, focus: 0 }).focus).toBe(0)
    for (const index of boardIcons.keys()) {
      if (index === at('Podcasts')) continue
      for (const [there, back] of [
        ['down', 'up'],
        ['up', 'down'],
      ] as const) {
        const moved = run([{ action: there }], { ...initialState, focus: index })
        if (moved.focus === index) continue
        expect(run([{ action: back }], moved).focus, boardIcons[index]?.label).toBe(index)
      }
    }
  })

  it("clamps the middle row's fifth icon, Podcasts, to the last column of the outer rows", () => {
    const podcasts = { ...initialState, focus: at('Podcasts') }
    expect(run([{ action: 'up' }], podcasts).focus).toBe(at('Widgets'))
    expect(run([{ action: 'down' }], podcasts).focus).toBe(at('Camera'))
    expect(run([{ action: 'down' }, { action: 'up' }], podcasts).focus).toBe(at('Mindful'))
  })

  it('opens the focused app on select and closes it on back or home', () => {
    const clock = { ...initialState, focus: at('Clock') }
    const opened = run([{ action: 'select' }], clock)
    expect(opened).toEqual({ ...clock, open: 'clock', opened: 1 })
    expect(run([{ action: 'left' }], opened)).toEqual(opened)
    expect(run([{ action: 'back' }], opened)).toEqual({ ...clock, opened: 1 })
    expect(run([{ action: 'home' }], opened)).toEqual({ ...clock, opened: 1 })
  })

  it('does nothing on select for an icon with no app', () => {
    const gallery = { ...initialState, focus: at('Gallery') }
    expect(run([{ action: 'select' }], gallery)).toEqual(gallery)
  })

  it("opens Closet on the remote board's Open Closet, if a Closet app is registered", () => {
    expect(run([{ action: 'openApp', app: 'closet' }]).open).toBe('closet')
    const withoutCloset = new Set([...appIds].filter((id) => id !== 'closet'))
    expect(step(initialState, { action: 'openApp', app: 'closet' }, iconApps, withoutCloset)).toBe(
      initialState,
    )
  })

  it('leaves the board as it is on Play or pause, Voice and volume at home', () => {
    const idle: Input[] = [
      { action: 'playPause' },
      { action: 'voice' },
      { action: 'volumeUp' },
      { action: 'volumeDown' },
    ]
    const home = { ...initialState, focus: at('Clock') }
    for (const input of idle) expect(run([input], home), input.action).toEqual(home)
  })
})

/** One input of each kind the contract has (glass.schema.json, Input). */
const everyInput: Input[] = [
  { action: 'up' },
  { action: 'down' },
  { action: 'left' },
  { action: 'right' },
  { action: 'select' },
  { action: 'back' },
  { action: 'home' },
  { action: 'playPause' },
  { action: 'voice' },
  { action: 'volumeUp' },
  { action: 'volumeDown' },
  { action: 'openApp', app: 'closet' },
]

describe('input while an app is open', () => {
  const inApp = { focus: at('Clock'), open: 'clock', opened: 1 }

  it('goes to the app: the arrows and Select, which Closet needs', () => {
    const toApp = everyInput.filter((input) => forApp(inApp, input)).map((input) => input.action)
    expect(toApp).toEqual(['up', 'down', 'left', 'right', 'select'])
  })

  it("leaves the shell's state as it is for each input the app takes", () => {
    for (const input of everyInput.filter((input) => forApp(inApp, input))) {
      expect(run([input], inApp), input.action).toBe(inApp)
    }
  })

  it('keeps Play or pause, Voice and volume with the shell, and leaves the app as it is', () => {
    const kept: Input[] = [
      { action: 'playPause' },
      { action: 'voice' },
      { action: 'volumeUp' },
      { action: 'volumeDown' },
    ]
    for (const input of kept) {
      expect(forApp(inApp, input), input.action).toBe(false)
      expect(run([input], inApp), input.action).toBe(inApp)
    }
  })

  it('goes to the shell, all of it, while no app is open', () => {
    for (const input of everyInput) expect(forApp(initialState, input), input.action).toBe(false)
  })

  it('switches to Closet on Open Closet, from another app', () => {
    expect(run([{ action: 'openApp', app: 'closet' }], inApp)).toEqual({
      ...inApp,
      open: 'closet',
      opened: 2,
    })
  })
})

describe('openings', () => {
  const back: Input = { action: 'back' }
  const openCloset: Input = { action: 'openApp', app: 'closet' }

  it('are counted each time an app opens, from the home view or from another app', () => {
    const clock = { ...initialState, focus: at('Clock') }
    expect(run([{ action: 'select' }], clock).opened).toBe(1)
    expect(run([{ action: 'select' }, back, { action: 'select' }], clock).opened).toBe(2)
    expect(run([{ action: 'select' }, openCloset], clock)).toEqual({
      ...clock,
      open: 'closet',
      opened: 2,
    })
  })

  it('make Back then Open Closet a new opening, even before React draws the close', () => {
    const closet = run([openCloset])
    expect(closet).toEqual({ focus: null, open: 'closet', opened: 1 })
    expect(run([back, openCloset], closet)).toEqual({ ...closet, opened: 2 })
  })

  it('are not counted by Open Closet while Closet is open, which keeps Closet as it is', () => {
    const closet = run([openCloset])
    expect(run([openCloset], closet)).toBe(closet)
  })

  it('are not counted by closing', () => {
    const closet = run([openCloset])
    expect(run([back], closet)).toEqual({ ...closet, open: null })
    expect(closeApp(closet, 'closet')).toEqual({ ...closet, open: null })
  })
})

describe('the app open at start (?open=)', () => {
  it('is the app with that id, as its first opening, with no focus on the home view behind it', () => {
    expect(startState('closet', appIds)).toEqual({ focus: null, open: 'closet', opened: 1 })
  })

  it('is none for no id, or an id no app has', () => {
    expect(startState(null, appIds)).toBe(initialState)
    expect(startState('gallery', appIds)).toBe(initialState)
  })
})

describe('an app that fails', () => {
  it('is closed, back to the home view with its focus as it was', () => {
    expect(closeApp({ focus: at('Clock'), open: 'clock', opened: 1 }, 'clock')).toEqual({
      focus: at('Clock'),
      open: null,
      opened: 1,
    })
  })

  it('closes nothing if another app is open by then', () => {
    const closet = { focus: null, open: 'closet', opened: 2 }
    expect(closeApp(closet, 'clock')).toBe(closet)
  })

  it('makes AppBoundary draw nothing in its place, and tell the shell', () => {
    let told = 0
    const boundary = new AppBoundary({ children: 'the app', onError: () => told++ })
    expect(boundary.render()).toBe('the app')
    boundary.state = AppBoundary.getDerivedStateFromError()
    expect(boundary.render()).toBeNull()
    boundary.componentDidCatch()
    expect(told).toBe(1)
  })
})

describe('Shell', () => {
  it('renders the board: 13 icons with no focus, the rail with Apps active, and two page dots', () => {
    const html = renderToStaticMarkup(<Shell apps={apps} />)
    expect(html.match(/data-icon="/g)).toHaveLength(13)
    expect(html).not.toContain('data-focused="true"')
    expect(html).toContain('aria-label="Apps" aria-current="page"')
    expect(html).toContain('aria-label="Page 1 of 2"')
  })

  it('opens the app named at start in a Screen with its label, and gives it AppProps', async () => {
    const received: AppProps[] = []
    const app = (props: AppProps) => {
      received.push(props)
      return <p>{typeof props.onInput}</p>
    }
    const withApp = apps.map((entry) =>
      entry.manifest.id === 'closet' ? { ...entry, load: async () => ({ default: app }) } : entry,
    )
    const { prelude } = await prerender(<Shell apps={withApp} initialApp="closet" />)
    const html = await new Response(prelude).text()
    // <!--$--> and <!--/$--> are React's marks around the Suspense boundary the app loads in.
    expect(html).toMatch(
      /^<main aria-label="Closet" style="[^"]*"><!--\$--><p>function<\/p><!--\/\$--><\/main>$/,
    )
    // Closet lists no capabilities: it gets no connection of its own.
    expect(received[0]).toEqual({ onInput: expect.any(Function), client: null })
  })

  it('shows the home view for an id no app has', () => {
    const html = renderToStaticMarkup(<Shell apps={apps} initialApp="gallery" />)
    expect(html).toContain('aria-label="Home view"')
  })
})
