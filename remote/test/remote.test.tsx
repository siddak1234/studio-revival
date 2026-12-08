import type { Input } from '@studio/bridge'
import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { PointerSample } from '../src/gesture.ts'
import Remote from '../src/Remote.tsx'
import { isInput } from './contract.ts'

const noop = () => undefined

/** An inline style as a map, so two styles compare whatever their order. */
function parseStyle(css: string): Record<string, string> {
  const style: Record<string, string> = {}
  for (const declaration of css.split(';')) {
    const colon = declaration.indexOf(':')
    if (colon > 0) style[declaration.slice(0, colon)] = declaration.slice(colon + 1)
  }
  return style
}

const unescapeHtml = (text: string) =>
  text
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')

interface Line {
  /** An element's tag and aria-label, or a text run, indented two spaces per level. */
  outline: string
  /** An element's inline style. */
  style?: Record<string, string>
}

/** Static markup as an outline, one line per element or text run. SVG contents are left out. */
function outline(html: string): Line[] {
  const lines: Line[] = []
  let depth = 0
  let insideSvg = 0
  for (const [, closing, tag, attributes = '', text] of html.matchAll(
    /<\/(\w+)>|<(\w+)([^>]*)>|([^<]+)/g,
  )) {
    const indent = '  '.repeat(depth)
    if (closing !== undefined) {
      depth--
      if (closing === 'svg') insideSvg--
    } else if (tag !== undefined) {
      if (insideSvg === 0) {
        const label = /aria-label="([^"]*)"/.exec(attributes)?.[1]
        const style = /style="([^"]*)"/.exec(attributes)?.[1]
        lines.push({
          outline: `${indent}${tag}${label === undefined ? '' : ` "${unescapeHtml(label)}"`}`,
          ...(style === undefined ? {} : { style: parseStyle(unescapeHtml(style)) }),
        })
      }
      if (tag === 'svg') insideSvg++
      depth++
    } else if (text !== undefined && insideSvg === 0) {
      lines.push({ outline: `${indent}${unescapeHtml(text)}` })
    }
  }
  return lines
}

/** The board's reset for every button: button{font-family:inherit;border:none;cursor:pointer;color:#fff;padding:0}. */
const reset = 'font-family:inherit;border:none;cursor:pointer;color:#fff;padding:0;'
/** The board's .rb, the four round buttons. */
const rb =
  'width:64px;height:64px;border-radius:32px;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center'
/** The board's .st, the Volume pill's minus and plus. */
const st =
  'width:44px;height:44px;border-radius:22px;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center'

/**
 * The Remote board (Remote.dc.html) as an outline, with each element's CSS as the board writes it.
 * Where the build differs from the board, the line says so; board.ts gives the reasons.
 */
function board(connected: boolean): Line[] {
  const line = (outline: string, css?: string): Line =>
    css === undefined ? { outline } : { outline, style: parseStyle(css) }
  return [
    // The board's frame, except: no fixed 390x844 (the remote fills the viewport), and the font
    // list as @studio/ui's token.
    line(
      'div',
      "height:100%;box-sizing:border-box;background:#000;font-family:'Inter', system-ui, sans-serif;color:#fff;padding:60px 24px 34px;display:flex;flex-direction:column",
    ),
    line('  div', 'display:flex;align-items:center;justify-content:space-between'),
    line(
      '    button',
      `${reset}height:40px;padding:0 16px;border-radius:20px;background:rgba(255,255,255,.14);font-size:16px;font-weight:600;display:flex;align-items:center;gap:6px`,
    ),
    line('      Studio Mirror'),
    line('      svg'),
    connected
      ? line('    span', 'font-size:14px;color:#4ade80;font-weight:600')
      : // Not drawn on the board: the "Connected" label's style in the surface label's colour.
        line('    span', 'font-size:14px;color:rgba(255,255,255,.6);font-weight:600'),
    line(connected ? '      Connected' : '      Not connected'),
    // The board's touch surface, plus touch-action:none and user-select:none, the latter also
    // prefixed for WebKit, which ignores the unprefixed property.
    line(
      '  div',
      'margin-top:22px;flex:1;border-radius:36px;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;touch-action:none;-webkit-user-select:none;user-select:none',
    ),
    line('    span', 'font-size:15px;font-weight:500;color:rgba(255,255,255,.6)'),
    line('      Swipe to move · tap to select'),
    line(
      '  div',
      'margin-top:26px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));justify-items:center',
    ),
    line('    button "Back"', reset + rb),
    line('      svg'),
    line('    button "Home"', reset + rb),
    line('      svg'),
    line('    button "Play or pause"', reset + rb),
    line('      svg'),
    line('    button "Voice"', reset + rb),
    line('      svg'),
    line(
      '  div',
      'margin-top:26px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px',
    ),
    line(
      '    button',
      `${reset}height:56px;border-radius:28px;background:rgba(255,255,255,.14);font-size:16px;font-weight:600`,
    ),
    line('      Open Closet'),
    line(
      '    div',
      'height:56px;box-sizing:border-box;border-radius:28px;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:space-between;padding:0 6px;font-size:16px;font-weight:600',
    ),
    line('      button "Volume down"', reset + st),
    line('        svg'),
    line('      Volume'),
    line('      button "Volume up"', reset + st),
    line('        svg'),
  ]
}

/** The board's artwork, verbatim from Remote.dc.html, in board order. */
const boardArtwork = [
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12.9 3.3a1.4 1.4 0 0 0-1.8 0L2.9 10.2a.9.9 0 0 0 .58 1.6H5v7.4A1.8 1.8 0 0 0 6.8 21h2.9v-5.6h4.6V21h2.9a1.8 1.8 0 0 0 1.8-1.8v-7.4h1.52a.9.9 0 0 0 .58-1.6Z"/></svg>',
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M4 5.2v13.6a.8.8 0 0 0 1.25.66L13 14.2V9.8L5.25 4.54A.8.8 0 0 0 4 5.2Z"/><rect x="14.6" y="5" width="2.4" height="14" rx="1"/><rect x="18.6" y="5" width="2.4" height="14" rx="1"/></svg>',
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>',
]

describe('the remote, rendered (react-dom/server)', () => {
  it("draws the board's elements, texts, labels and styles, connected", () => {
    const html = renderToStaticMarkup(<Remote connected send={noop} />)
    expect(outline(html)).toEqual(board(true))
  })

  it('says "Not connected" until the mirror welcomes the remote, and is otherwise the same', () => {
    const html = renderToStaticMarkup(<Remote connected={false} send={noop} />)
    expect(outline(html)).toEqual(board(false))
  })

  it("draws the board's artwork as the board does", () => {
    const html = renderToStaticMarkup(<Remote connected send={noop} />)
    // React writes an empty SVG element as <path ...></path>, where the board writes <path .../>.
    const expected = boardArtwork.map((svg) => svg.replace(/<(\w+)([^>]*)\/>/g, '<$1$2></$1>'))
    expect(html.match(/<svg.*?<\/svg>/g)).toEqual(expected)
  })
})

/** Every element in a tree, depth first. */
function* elements(node: ReactNode): Generator<ReactElement<Record<string, unknown>>> {
  if (Array.isArray(node)) {
    for (const child of node) yield* elements(child as ReactNode)
  } else if (isValidElement<Record<string, unknown>>(node)) {
    yield node
    yield* elements(node.props.children as ReactNode)
  }
}

/**
 * The remote's element tree, with what it sends. Remote is a pure function of its props, so it is
 * called directly and its handlers are called as the browser would call them.
 */
function tree() {
  const sent: Input[] = []
  const all = [...elements(Remote({ connected: true, send: (input) => sent.push(input) }))]
  return { sent, all }
}

/** The button whose aria-label or text is `name`. */
function button(all: ReactElement<Record<string, unknown>>[], name: string) {
  const found = all.find(
    (element) =>
      element.type === 'button' &&
      (element.props['aria-label'] === name ||
        [element.props.children].flat().some((child) => child === name)),
  )
  if (!found) throw new Error(`no button named ${name}`)
  return found
}

describe('each control sends its Input', () => {
  it.each([
    ['Back', { action: 'back' }],
    ['Home', { action: 'home' }],
    ['Play or pause', { action: 'playPause' }],
    ['Voice', { action: 'voice' }],
    ['Open Closet', { action: 'openApp', app: 'closet' }],
    ['Volume down', { action: 'volumeDown' }],
    ['Volume up', { action: 'volumeUp' }],
  ] satisfies [string, Input][])(
    '%s sends %j, which the Control protocol accepts',
    (name, input) => {
      const { sent, all } = tree()
      const onClick = button(all, name).props.onClick as () => void
      onClick()
      expect(sent).toEqual([input])
      expect(isInput(sent[0]), JSON.stringify(isInput.errors)).toBe(true)
    },
  )

  it('the "Studio Mirror" button sends nothing and opens nothing: the board draws no menu', () => {
    const { all } = tree()
    expect(button(all, 'Studio Mirror').props.onClick).toBeUndefined()
  })

  it('the touch surface sends a swipe by its dominant axis and a tap as select', () => {
    const { sent, all } = tree()
    const surface = all.find((element) => element.props.onPointerDown !== undefined)
    if (!surface) throw new Error('no element takes pointer input')
    expect(renderToStaticMarkup(surface)).toContain('Swipe to move · tap to select')
    const handle = (name: string, event: PointerSample) =>
      (surface.props[name] as (event: PointerSample) => void)(event)
    const currentTarget = { setPointerCapture: noop }
    const at = (x: number, y: number): PointerSample => ({
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: x,
      clientY: y,
      currentTarget,
    })
    handle('onPointerDown', at(100, 100))
    handle('onPointerUp', at(130, 300))
    handle('onPointerDown', at(100, 100))
    handle('onPointerCancel', at(100, 100))
    handle('onPointerUp', at(300, 100))
    handle('onPointerDown', at(100, 100))
    handle('onPointerUp', at(103, 96))
    expect(sent).toEqual([{ action: 'down' }, { action: 'select' }])
  })
})
