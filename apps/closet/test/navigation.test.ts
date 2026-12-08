import type { Input } from '@studio/bridge'
import { describe, expect, it } from 'vitest'
import {
  type ClosetState,
  type Focus,
  initialState,
  type Row,
  rowLength,
  rows,
  step,
} from '../src/navigation.ts'

const run = (inputs: Input[], from: ClosetState = initialState) => inputs.reduce(step, from)
const at = (row: Row, index: number, from: ClosetState = initialState): ClosetState => ({
  ...from,
  focus: { row, index },
})
const arrows = ['up', 'down', 'left', 'right'] as const
const select: Input = { action: 'select' }

/** The board's rows of controls and how many each holds (Closet.dc.html). */
const boardRows: [Row, number][] = [
  ['categories', 4],
  ['items', 4],
  ['colors', 5],
  ['sizes', 5],
  ['actions', 2],
]

describe('rows', () => {
  it("are the board's controls, top to bottom: categories, items, colours, sizes and the two actions", () => {
    expect(rows.map((row) => [row, rowLength(initialState, row)])).toEqual(boardRows)
  })
})

describe('at rest', () => {
  it("is the board's initial state: Dresses, Wrap Dress, Black and M, with no focus", () => {
    expect(initialState).toEqual({ cat: 0, item: 0, color: 0, size: 2, focus: null })
  })

  it('shows the focus on the first category at the first arrow, whichever it is', () => {
    for (const action of arrows) {
      expect(run([{ action }]).focus, action).toEqual({ row: 'categories', index: 0 })
    }
  })

  it('picks nothing on Select while nothing is focused', () => {
    expect(run([select])).toBe(initialState)
  })
})

describe('arrows', () => {
  it('move within a row and stop at its ends', () => {
    for (const [row, length] of boardRows) {
      expect(run([{ action: 'left' }], at(row, 0)).focus, row).toEqual({ row, index: 0 })
      const rights = Array<Input>(length + 2).fill({ action: 'right' })
      expect(run(rights, at(row, 0)).focus, row).toEqual({ row, index: length - 1 })
      expect(run([{ action: 'left' }], at(row, 2)).focus, row).toEqual({ row, index: 1 })
    }
  })

  it('move between rows in board order, keeping the index, clamped to the row they move to', () => {
    expect(run([{ action: 'down' }], at('categories', 3)).focus).toEqual({ row: 'items', index: 3 })
    expect(run([{ action: 'down' }], at('items', 2)).focus).toEqual({ row: 'colors', index: 2 })
    expect(run([{ action: 'down' }], at('colors', 4)).focus).toEqual({ row: 'sizes', index: 4 })
    expect(run([{ action: 'down' }], at('sizes', 4)).focus).toEqual({ row: 'actions', index: 1 })
    expect(run([{ action: 'up' }], at('colors', 4)).focus).toEqual({ row: 'items', index: 3 })
    expect(run([{ action: 'up' }], at('actions', 1)).focus).toEqual({ row: 'sizes', index: 1 })
  })

  it("keep the index, not the place on the glass: the board's rows do not line up, so some land beside the control below", () => {
    // Measured on the board at 1080 px: Shirt Dress is under Shoes, Slip Dress mostly under
    // Bottoms, Order mostly under XS, and Black and Navy under Shirt Dress.
    const down = (row: Row, index: number) => run([{ action: 'down' }], at(row, index)).focus
    expect(down('categories', 3), 'Shoes').toEqual({ row: 'items', index: 3 })
    expect(down('categories', 2), 'Bottoms').toEqual({ row: 'items', index: 2 })
    expect(down('sizes', 0), 'XS').toEqual({ row: 'actions', index: 0 })
    expect(down('items', 2), 'Shirt Dress').toEqual({ row: 'colors', index: 2 })
  })

  it('stop at the top and bottom rows', () => {
    expect(run([{ action: 'up' }], at('categories', 2)).focus).toEqual({
      row: 'categories',
      index: 2,
    })
    expect(run([{ action: 'down' }], at('actions', 1)).focus).toEqual({ row: 'actions', index: 1 })
  })

  it('come back with the reverse move, except from an index the next row lacks', () => {
    for (const [row, length] of boardRows) {
      for (let index = 0; index < length; index++) {
        for (const [there, back] of [
          ['down', 'up'],
          ['up', 'down'],
          ['left', 'right'],
          ['right', 'left'],
        ] as const) {
          const moved = run([{ action: there }], at(row, index))
          const target = moved.focus as Focus
          if (target.row === row && target.index === index) continue
          const lacked = target.row !== row && target.index !== index
          if (lacked) continue
          expect(run([{ action: back }], moved).focus, `${row} ${index} ${there}`).toEqual({
            row,
            index,
          })
        }
      }
    }
  })

  it('change nothing but the focus', () => {
    const picked = { ...initialState, cat: 2, item: 3, color: 4, size: 0 }
    for (const action of arrows) {
      const { focus: _, ...rest } = run([{ action }], at('colors', 1, picked))
      expect(rest, action).toEqual({ cat: 2, item: 3, color: 4, size: 0 })
    }
  })
})

describe("Select picks what is focused, as the board's pick() does", () => {
  const picked = { ...initialState, cat: 1, item: 2, color: 3, size: 4 }

  it('a category, which also takes its first item and keeps the colour and size', () => {
    for (let index = 0; index < 4; index++) {
      expect(run([select], at('categories', index, picked))).toEqual({
        ...at('categories', index, picked),
        cat: index,
        item: 0,
      })
    }
  })

  it('an item, a colour or a size, and nothing else', () => {
    for (let index = 0; index < 4; index++) {
      expect(run([select], at('items', index, picked))).toEqual({
        ...at('items', index, picked),
        item: index,
      })
    }
    for (let index = 0; index < 5; index++) {
      expect(run([select], at('colors', index, picked))).toEqual({
        ...at('colors', index, picked),
        color: index,
      })
      expect(run([select], at('sizes', index, picked))).toEqual({
        ...at('sizes', index, picked),
        size: index,
      })
    }
  })

  it('nothing for Bring It to Me and Order, which wait for decision 21', () => {
    for (const index of [0, 1]) {
      const focused = at('actions', index, picked)
      expect(run([select], focused)).toBe(focused)
    }
  })
})

describe('other input', () => {
  it('changes nothing: Back, Home, Open Closet, Play or pause, Voice and volume, which the shell keeps', () => {
    const focused = at('items', 1, { ...initialState, cat: 3 })
    const others: Input[] = [
      { action: 'playPause' },
      { action: 'voice' },
      { action: 'volumeUp' },
      { action: 'volumeDown' },
      { action: 'back' },
      { action: 'home' },
      { action: 'openApp', app: 'closet' },
    ]
    for (const input of others) expect(run([input], focused), input.action).toBe(focused)
  })
})

describe('the remote reaches the board', () => {
  it('every state its logic can reach: 4 categories x 4 items x 5 colours x 5 sizes', () => {
    const key = (s: object) => JSON.stringify(s)
    const seen = new Map([[key(initialState), initialState]])
    const queue = [initialState]
    for (let state = queue.shift(); state; state = queue.shift()) {
      for (const action of [...arrows, 'select'] as const) {
        const next = step(state, { action })
        if (!seen.has(key(next))) {
          seen.set(key(next), next)
          queue.push(next)
        }
      }
    }
    const boardStates = new Set([...seen.values()].map(({ focus: _, ...rest }) => key(rest)))
    expect(boardStates.size).toBe(4 * 4 * 5 * 5)
  })
})
