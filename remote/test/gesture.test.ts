import { describe, expect, it } from 'vitest'
import {
  classify,
  type PointerSample,
  pressCancel,
  pressEnd,
  pressStart,
  type SurfaceInput,
  TAP_RADIUS,
} from '../src/gesture.ts'
import { isInput } from './contract.ts'

describe('the gesture classifier', () => {
  it('states its tap threshold: 16 CSS px', () => {
    expect(TAP_RADIUS).toBe(16)
  })

  it.each([
    [0, 0],
    [15, 0],
    [0, -15],
    [-10, 12],
    [11, 11],
  ])('reads a press that ends (%d, %d) px from its start as a tap: select', (dx, dy) => {
    expect(classify(dx, dy)).toEqual({ action: 'select' })
  })

  it.each([
    [16, 0, 'right'],
    [-16, 0, 'left'],
    [0, 16, 'down'],
    [0, -16, 'up'],
  ] as const)(
    'reads a press that ends (%d, %d) px away, the threshold, as a swipe: %s',
    (dx, dy, action) => {
      expect(classify(dx, dy)).toEqual({ action })
    },
  )

  it('measures the distance in a straight line, not per axis', () => {
    // 12 px on each axis is under 16 on both, but 17 px from the start.
    expect(classify(12, 12)).toEqual({ action: 'right' })
  })

  it.each([
    [120, -40, 'right'],
    [-120, 40, 'left'],
    [40, 120, 'down'],
    [-40, -120, 'up'],
    [30, -31, 'up'],
  ] as const)('sends a swipe of (%d, %d) by its dominant axis: %s', (dx, dy, action) => {
    expect(classify(dx, dy)).toEqual({ action })
  })

  it('counts an exact diagonal as horizontal', () => {
    expect(classify(40, 40)).toEqual({ action: 'right' })
    expect(classify(-40, -40)).toEqual({ action: 'left' })
  })

  it('only ever sends inputs the Control protocol accepts', () => {
    for (const [dx, dy] of [
      [0, 0],
      [50, 0],
      [-50, 0],
      [0, 50],
      [0, -50],
    ] as const) {
      expect(isInput(classify(dx, dy)), JSON.stringify(isInput.errors)).toBe(true)
    }
  })
})

/** A stand-in for the touch surface element: it records which pointers it captured. */
function surface() {
  const captured: number[] = []
  return { captured, setPointerCapture: (pointerId: number) => captured.push(pointerId) }
}

/** A pointer event at (x, y) on `target`: the first finger, unless `extra` says otherwise. */
function at(
  target: PointerSample['currentTarget'],
  x: number,
  y: number,
  extra: Partial<PointerSample> = {},
): PointerSample {
  return {
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: x,
    clientY: y,
    currentTarget: target,
    ...extra,
  }
}

describe('a press on the touch surface', () => {
  it('sends one input when it ends, from where it started to where it ended', () => {
    const target = surface()
    const sent: SurfaceInput[] = []
    const send = (input: SurfaceInput) => sent.push(input)
    pressStart(at(target, 200, 300))
    pressEnd(at(target, 200, 220), send)
    pressStart(at(target, 100, 100))
    pressEnd(at(target, 104, 97), send)
    pressEnd(at(target, 300, 97), send)
    expect(sent).toEqual([{ action: 'up' }, { action: 'select' }])
  })

  it('captures its pointer, so a swipe that leaves the surface still ends on it', () => {
    const target = surface()
    pressStart(at(target, 10, 10, { pointerId: 7 }))
    expect(target.captured).toEqual([7])
  })

  it('sends nothing when the browser cancels it', () => {
    const target = surface()
    const sent: SurfaceInput[] = []
    pressStart(at(target, 0, 0))
    pressCancel({ pointerId: 1, currentTarget: target })
    pressEnd(at(target, 0, 0), (input) => sent.push(input))
    expect(sent).toEqual([])
  })

  it('ignores a second finger, a mouse button other than the main one, and an end with no start', () => {
    const target = surface()
    const sent: SurfaceInput[] = []
    const send = (input: SurfaceInput) => sent.push(input)
    pressEnd(at(target, 0, 0), send)
    pressStart(at(target, 0, 0, { button: 2 }))
    pressEnd(at(target, 0, 0, { button: 2 }), send)
    pressStart(at(target, 100, 100))
    pressStart(at(target, 300, 100, { pointerId: 2, isPrimary: false }))
    pressCancel({ pointerId: 2, currentTarget: target })
    pressEnd(at(target, 0, 100, { pointerId: 2, isPrimary: false }), send)
    pressEnd(at(target, 160, 100), send)
    expect(sent).toEqual([{ action: 'right' }])
    expect(target.captured).toEqual([1])
  })

  it('keeps presses on two surfaces apart', () => {
    const a = surface()
    const b = surface()
    const sent: SurfaceInput[] = []
    pressStart(at(a, 0, 0))
    pressStart(at(b, 0, 100))
    pressEnd(at(b, 0, 0), (input) => sent.push(input))
    pressEnd(at(a, 0, 0), (input) => sent.push(input))
    expect(sent).toEqual([{ action: 'up' }, { action: 'select' }])
  })
})
