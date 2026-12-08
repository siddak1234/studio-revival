import type { Input } from '@studio/bridge'
import { textStyles } from '@studio/ui'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { board as boardStyles } from '../src/board.ts'
import { Closet } from '../src/Closet.tsx'
import ClosetApp from '../src/index.tsx'
import { type ClosetState, type Focus, initialState, type Row } from '../src/navigation.ts'

/** An inline style as a map, so two styles compare whatever their order. */
function parseStyle(css: string): Record<string, string> {
  const style: Record<string, string> = {}
  for (const declaration of css.split(';')) {
    const colon = declaration.indexOf(':')
    if (colon > 0) style[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim()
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
  /** An element's tag, role and aria-label, or a text run, indented two spaces per level. */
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
    /<\/(\w+)>|<(\w+)([^>]*?)\/?>|([^<]+)/g,
  )) {
    const indent = '  '.repeat(depth)
    if (closing !== undefined) {
      depth--
      if (closing === 'svg') insideSvg--
    } else if (tag !== undefined) {
      if (insideSvg === 0) {
        const role = /role="([^"]*)"/.exec(attributes)?.[1]
        const label = /aria-label="([^"]*)"/.exec(attributes)?.[1]
        const style = /style="([^"]*)"/.exec(attributes)?.[1]
        lines.push({
          outline: `${indent}${tag}${role === undefined ? '' : `[${role}]`}${label === undefined ? '' : ` "${unescapeHtml(label)}"`}`,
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

/** Each run of text in static markup, with the font weight the nearest element around it sets, if any. */
function textWeights(html: string): { text: string; weight: string | undefined }[] {
  const weights: (string | undefined)[] = []
  const runs: { text: string; weight: string | undefined }[] = []
  for (const [, closing, tag, attributes = '', text] of html.matchAll(
    /<\/(\w+)>|<(\w+)([^>]*?)\/?>|([^<]+)/g,
  )) {
    if (closing !== undefined) {
      weights.pop()
    } else if (tag !== undefined) {
      const style = parseStyle(unescapeHtml(/style="([^"]*)"/.exec(attributes)?.[1] ?? ''))
      weights.push(style['font-weight'] ?? weights.at(-1))
    } else if (text !== undefined) {
      runs.push({ text: unescapeHtml(text), weight: weights.at(-1) })
    }
  }
  return runs
}

// The Closet board (Closet.dc.html, sha256 6c9d2e1e…), transcribed: its stylesheet, its markup
// with each element's CSS as the board writes it, and its renderVals. Where the build differs from
// the board, the line says so.

/** The board's stylesheet rules for these elements. */
const buttonReset =
  'font-family:inherit;cursor:pointer;border:none;color:#fff;background:none;padding:0'
const bk = 'position:absolute;width:88px;height:88px;border:0 solid rgba(255,255,255,.75)'
const focusVisible = 'outline:4px solid #fff;outline-offset:5px'

/** renderVals' data and its selected and unselected styles. */
const cats = [
  {
    label: 'Dresses',
    items: [
      ['Wrap Dress', 'Wrap'],
      ['Slip Dress', 'Slip'],
      ['Shirt Dress', 'Shirt'],
      ['Knit Dress', 'Knit'],
    ],
  },
  {
    label: 'Tops',
    items: [
      ['Crew Tee', 'Tee'],
      ['Tank Top', 'Tank'],
      ['Poplin Blouse', 'Blouse'],
      ['Knit Top', 'Knit'],
    ],
  },
  {
    label: 'Bottoms',
    items: [
      ['Tailored Trouser', 'Trouser'],
      ['Straight Jean', 'Jean'],
      ['Pleated Short', 'Short'],
      ['Midi Skirt', 'Skirt'],
    ],
  },
  {
    label: 'Shoes',
    items: [
      ['Court Sneaker', 'Sneaker'],
      ['Ankle Boot', 'Boot'],
      ['Ballet Flat', 'Flat'],
      ['Slide Sandal', 'Sandal'],
    ],
  },
] as const
const paletteOf = [
  { label: 'Black', hex: '#1c1c1e' },
  { label: 'Navy', hex: '#26385e' },
  { label: 'Sage', hex: '#7d9a76' },
  { label: 'Clay', hex: '#c8613c' },
  { label: 'Bone', hex: '#e4dccf' },
] as const
const sizeList = ['XS', 'S', 'M', 'L', 'XL'] as const
const on = 'background:#fff;color:#000'
const off = 'background:rgba(255,255,255,.14);color:#fff'

/** The board at state `s`, with the board's focus style on `focus` if given. */
function board(s: ClosetState, focus: Focus | null = s.focus): Line[] {
  const line = (outline: string, css?: string): Line =>
    css === undefined ? { outline } : { outline, style: parseStyle(css) }
  // A control: the board's button reset, then its own style, then the focus style if focused.
  const control = (outline: string, css: string, row: Row, index: number) =>
    line(
      outline,
      `${buttonReset};${css}${focus?.row === row && focus.index === index ? `;${focusVisible}` : ''}`,
    )
  const cat = cats[s.cat] as (typeof cats)[number]
  const item = cat.items[s.item] as readonly [string, string]
  const color = paletteOf[s.color] as (typeof paletteOf)[number]
  return [
    // The board's layer over its backdrop, without mix-blend-mode:normal, CSS's initial value.
    // The board's root, the 1080x1920 black panel, is the shell's Screen, which also sets
    // font-weight 500 where the board's root leaves 400; every run of text below sets its own.
    line('div', 'position:absolute;inset:0'),
    line(
      '  h1',
      'position:absolute;left:240px;right:240px;top:66px;margin:0;text-align:center;font-size:48px;line-height:68px;font-weight:700;pointer-events:none',
    ),
    line('    Closet'),
    // The board's <a href="Main.dc.html" aria-label="Back to Home">, drawn as an image with the
    // same label: the remote's Back and Home return to the home view, through the shell.
    line(
      '  div[img] "Back to Home"',
      'position:absolute;left:56px;top:56px;width:88px;height:88px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center',
    ),
    line('    svg'),
    line(
      '  div',
      'position:absolute;right:56px;top:68px;height:64px;padding:0 26px;border-radius:32px;background:rgba(255,255,255,.16);display:flex;align-items:center;gap:12px;font-size:26px;font-weight:600',
    ),
    line('    span', 'width:14px;height:14px;border-radius:50%;background:#4ade80'),
    line('    Camera on'),
    line(
      '  div',
      `${bk};left:56px;top:184px;border-top-width:6px;border-left-width:6px;border-top-left-radius:44px`,
    ),
    line(
      '  div',
      `${bk};right:56px;top:184px;border-top-width:6px;border-right-width:6px;border-top-right-radius:44px`,
    ),
    line(
      '  div',
      `${bk};left:56px;top:1004px;border-bottom-width:6px;border-left-width:6px;border-bottom-left-radius:44px`,
    ),
    line(
      '  div',
      `${bk};right:56px;top:1004px;border-bottom-width:6px;border-right-width:6px;border-bottom-right-radius:44px`,
    ),
    line(
      '  div',
      'position:absolute;left:200px;right:200px;top:470px;display:flex;flex-direction:column;align-items:center;gap:20px;text-align:center',
    ),
    line('    svg'),
    line('    div', 'font-size:40px;line-height:50px;font-weight:600'),
    line('      Live camera view'),
    line('    div', 'font-size:28px;line-height:40px;font-weight:500;color:rgba(255,255,255,.75)'),
    line('      Your camera image fills this area, with the selected piece fitted to you.'),
    line(
      '  div',
      'position:absolute;left:92px;top:984px;height:64px;padding:0 28px;border-radius:32px;background:rgba(255,255,255,.16);display:flex;align-items:center;font-size:26px;font-weight:600',
    ),
    line(`    Trying on: ${item[0]} in ${color.label}`),
    line(
      '  section "Closet controls"',
      'position:absolute;left:40px;right:40px;bottom:40px;box-sizing:border-box;border-radius:64px;background:rgba(255,255,255,.12);padding:44px 48px 48px',
    ),
    line('    div', 'display:flex;align-items:center;justify-content:space-between;height:48px'),
    line('      div', 'font-size:40px;font-weight:700'),
    line(`        ${item[0]}`),
    line('      div', 'font-size:34px;font-weight:600;color:rgba(255,255,255,.75)'),
    line('        [PRICE]'),
    line('    div', 'margin-top:26px;display:flex;gap:14px'),
    ...cats.flatMap((c, i) => [
      control(
        '      button',
        `height:64px;padding:0 30px;border-radius:32px;font-size:27px;font-weight:600;${i === s.cat ? on : off}`,
        'categories',
        i,
      ),
      line(`        ${c.label}`),
    ]),
    line(
      '    div',
      'margin-top:24px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px',
    ),
    ...cat.items.flatMap((g, i) => [
      control(
        `      button "${g[0]}"`,
        `height:168px;border-radius:36px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;${i === s.item ? on : off}`,
        'items',
        i,
      ),
      line('        svg'),
      line('        span', 'font-size:24px;font-weight:500'),
      line(`          ${g[1]}`),
    ]),
    line(
      '    div',
      'margin-top:28px;display:flex;align-items:center;justify-content:space-between;height:70px',
    ),
    line('      span', 'font-size:28px;font-weight:500;color:rgba(255,255,255,.75)'),
    line(`        Color · ${color.label}`),
    line('      div', 'display:flex;gap:14px'),
    ...paletteOf.flatMap((k, i) => [
      control(
        `        button "${k.label}"`,
        `display:block;box-sizing:border-box;width:70px;height:70px;padding:6px;border-radius:50%;border:3px solid ${i === s.color ? '#fff' : 'transparent'}`,
        'colors',
        i,
      ),
      line(
        '          span',
        `display:block;width:100%;height:100%;border-radius:50%;background:${k.hex};box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)`,
      ),
    ]),
    line(
      '    div',
      'margin-top:22px;display:flex;align-items:center;justify-content:space-between;height:64px',
    ),
    line('      span', 'font-size:28px;font-weight:500;color:rgba(255,255,255,.75)'),
    line('        Size'),
    line('      div', 'display:flex;gap:12px'),
    ...sizeList.flatMap((z, i) => [
      control(
        '        button',
        `width:84px;height:64px;border-radius:32px;font-size:26px;font-weight:600;${i === s.size ? on : off}`,
        'sizes',
        i,
      ),
      line(`          ${z}`),
    ]),
    line(
      '    div',
      'margin-top:34px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px',
    ),
    control(
      '      button',
      'height:108px;border-radius:54px;background:rgba(255,255,255,.18);font-size:34px;font-weight:700',
      'actions',
      0,
    ),
    line('        Bring It to Me'),
    control(
      '      button',
      'height:108px;border-radius:54px;background:#e9553a;font-size:34px;font-weight:700',
      'actions',
      1,
    ),
    line('        Order'),
  ]
}

/** The board's artwork, verbatim from Closet.dc.html, at state `s` (each tile's garment takes its ink). */
function boardArtwork(s: ClosetState): string[] {
  const garments = [
    'M9 3h1.6L12 6l1.4-3H15l-.6 4.2 1.4 2.3-1.2 1.2L19 20.5H5l4.4-9.8-1.2-1.2 1.4-2.3Z',
    'M8.6 3.6 12 5.2l3.4-1.6 5 2.9-1.9 4.1-2.1-.9V20H7.6V9.7l-2.1.9-1.9-4.1Z',
    'M6.5 3.5h11l1.6 17h-5.2L12 9.6 10.1 20.5H4.9Z',
    'M3.5 8.5h3.6l2.6 3.3 6.4 1.9a3.6 3.6 0 0 1 2.6 3.4v.7H3.5ZM3.5 18.8h15.2v.4a1.3 1.3 0 0 1-1.3 1.3H4.8a1.3 1.3 0 0 1-1.3-1.3Z',
  ]
  // React writes an empty SVG element as <path ...></path>, where the board writes <path .../>.
  return [
    '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7"/></svg>',
    '<svg width="96" height="96" viewBox="0 0 24 24" fill="#fff" fill-opacity=".85" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="M17 10.2l3.6-2.3a.9.9 0 0 1 1.4.76v6.68a.9.9 0 0 1-1.4.76L17 13.8Z"/></svg>',
    ...[0, 1, 2, 3].map(
      (i) =>
        `<svg width="76" height="76" viewBox="0 0 24 24" aria-hidden="true"><path d="${garments[s.cat]}" fill="${i === s.item ? '#000' : '#fff'}"/></svg>`,
    ),
  ].map((svg) => svg.replace(/<(\w+)([^>]*)\/>/g, '<$1$2></$1>'))
}

/** Every state the board's logic can reach: each category, item, colour and size. */
const boardStates: ClosetState[] = [0, 1, 2, 3].flatMap((cat) =>
  [0, 1, 2, 3].flatMap((item) =>
    [0, 1, 2, 3, 4].flatMap((color) =>
      [0, 1, 2, 3, 4].map((size) => ({ cat, item, color, size, focus: null })),
    ),
  ),
)

/** Every control the remote's focus can reach, by row. */
const controls: Focus[] = (
  [
    ['categories', 4],
    ['items', 4],
    ['colors', 5],
    ['sizes', 5],
    ['actions', 2],
  ] as const
).flatMap(([row, length]) => Array.from({ length }, (_, index) => ({ row, index })))

const render = (state: ClosetState) => renderToStaticMarkup(<Closet state={state} />)
/** The SVG elements in static markup, whole. */
const artwork = (html: string) => html.match(/<svg.*?<\/svg>/g)

describe('Closet, rendered (react-dom/server)', () => {
  it('draws the board at rest: its elements, texts, labels and CSS, with Dresses, Wrap Dress, Black and M picked and no focus', () => {
    expect(outline(render(initialState))).toEqual(board(initialState))
    expect(render(initialState)).not.toContain('outline')
  })

  it("draws the board, artwork included, at every state the board's logic can reach (400): each tile's garment in its category's glyph and ink", () => {
    expect(boardStates).toHaveLength(400)
    for (const state of boardStates) {
      const html = render(state)
      expect(outline(html), JSON.stringify(state)).toEqual(board(state))
      expect(artwork(html), JSON.stringify(state)).toEqual(boardArtwork(state))
    }
  })

  it("draws the board's focus style on the focused control, and on no other", () => {
    expect(controls).toHaveLength(20)
    for (const focus of controls) {
      const state = { ...initialState, cat: 2, item: 1, color: 3, size: 0, focus }
      const html = render(state)
      expect(outline(html), JSON.stringify(focus)).toEqual(board(state))
      expect(artwork(html), JSON.stringify(focus)).toEqual(boardArtwork(state))
      expect(html.match(/outline:4px solid #fff;outline-offset:5px/g)).toHaveLength(1)
    }
  })

  it("sets a font weight around every run of text, so the shell's Screen, at 500 where the board's root leaves 400, changes no pixel", () => {
    for (const state of [
      ...boardStates,
      ...controls.map((focus) => ({ ...initialState, focus })),
    ]) {
      const runs = textWeights(render(state))
      // 24 text nodes: on the glass, the camera view's text wraps to two of the 25 runs of text.
      expect(runs).toHaveLength(24)
      for (const { text, weight } of runs) expect(weight, text).toMatch(/^[567]00$/)
    }
  })

  it("takes the board's title and label styles from @studio/ui, where the placeholder screens take them too", () => {
    expect(boardStyles.title).toMatchObject(textStyles.title)
    expect(boardStyles.rowLabel).toBe(textStyles.label)
  })
})

describe('the Closet app', () => {
  it('opens at rest, and does not subscribe while it renders (pnpm test:e2e drives it mounted)', () => {
    const subscribed: unknown[] = []
    const onInput = (listener: (input: Input) => void) => {
      subscribed.push(listener)
      return () => undefined
    }
    expect(renderToStaticMarkup(<ClosetApp onInput={onInput} />)).toBe(render(initialState))
    expect(subscribed).toEqual([])
  })
})
