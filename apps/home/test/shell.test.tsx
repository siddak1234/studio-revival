import type { Input } from '@studio/bridge'
import { boardIcons } from '@studio/ui'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { gridRows, type HomeState, iconAppIds, initialState, step } from '../src/navigation.ts'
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
    expect(run([{ action: 'up' }], { focus: 0, open: null }).focus).toBe(0)
    for (const index of boardIcons.keys()) {
      if (index === at('Podcasts')) continue
      for (const [there, back] of [
        ['down', 'up'],
        ['up', 'down'],
      ] as const) {
        const moved = run([{ action: there }], { focus: index, open: null })
        if (moved.focus === index) continue
        expect(run([{ action: back }], moved).focus, boardIcons[index]?.label).toBe(index)
      }
    }
  })

  it("clamps the middle row's fifth icon, Podcasts, to the last column of the outer rows", () => {
    const podcasts = { focus: at('Podcasts'), open: null }
    expect(run([{ action: 'up' }], podcasts).focus).toBe(at('Widgets'))
    expect(run([{ action: 'down' }], podcasts).focus).toBe(at('Tools'))
    expect(run([{ action: 'down' }, { action: 'up' }], podcasts).focus).toBe(at('Mindful'))
  })

  it('opens the focused app on select and closes it on back or home', () => {
    const clock = { focus: at('Clock'), open: null }
    const opened = run([{ action: 'select' }], clock)
    expect(opened.open).toBe('clock')
    expect(run([{ action: 'left' }], opened)).toEqual(opened)
    expect(run([{ action: 'back' }], opened)).toEqual(clock)
    expect(run([{ action: 'home' }], opened)).toEqual(clock)
  })

  it('does nothing on select for an icon with no app', () => {
    const gallery = { focus: at('Gallery'), open: null }
    expect(run([{ action: 'select' }], gallery)).toEqual(gallery)
  })

  it("opens Closet on the remote board's Open Closet, if a Closet app is registered", () => {
    expect(run([{ action: 'openApp', app: 'closet' }]).open).toBe('closet')
    const withoutCloset = new Set([...appIds].filter((id) => id !== 'closet'))
    expect(step(initialState, { action: 'openApp', app: 'closet' }, iconApps, withoutCloset)).toBe(
      initialState,
    )
  })

  it('does nothing yet on Play or pause, Voice and volume, at home or in an app', () => {
    const idle: Input[] = [
      { action: 'playPause' },
      { action: 'voice' },
      { action: 'volumeUp' },
      { action: 'volumeDown' },
    ]
    const home = { focus: at('Clock'), open: null }
    const inApp = { focus: at('Clock'), open: 'clock' }
    for (const input of idle) {
      expect(run([input], home), input.action).toEqual(home)
      expect(run([input], inApp), input.action).toEqual(inApp)
    }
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
})
