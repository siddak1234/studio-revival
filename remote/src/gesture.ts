import type { KeyInput } from '@studio/bridge'

/**
 * The touch surface's tap threshold, in CSS px: a press that ends less than this far, in a straight
 * line, from where it started is a tap; one that ends this far or further is a swipe. Neither the
 * board nor the plan gives a number, so this is our pick (README.md, Choices).
 */
export const TAP_RADIUS = 16

/** What one press on the touch surface sends ("Swipe to move · tap to select" on the board). */
export interface SurfaceInput {
  action: Extract<KeyInput['action'], 'up' | 'down' | 'left' | 'right' | 'select'>
}

/**
 * The gesture classifier. A press that ended (dx, dy) CSS px from where it started (y grows
 * downward, as on screen) is a tap, which sends select, or a swipe, which sends up, down, left or
 * right by its dominant axis. An exact diagonal counts as horizontal. Only where the press starts
 * and ends counts, not the path between or how long it lasts.
 */
export function classify(dx: number, dy: number): SurfaceInput {
  if (Math.hypot(dx, dy) < TAP_RADIUS) return { action: 'select' }
  if (Math.abs(dx) >= Math.abs(dy)) return { action: dx > 0 ? 'right' : 'left' }
  return { action: dy > 0 ? 'down' : 'up' }
}

/** The parts of a pointer event the touch surface reads; React's PointerEvent has them all. */
export interface PointerSample {
  pointerId: number
  isPrimary: boolean
  /** The button that changed: 0 for a touch, a pen tip or the main mouse button. */
  button: number
  clientX: number
  clientY: number
  currentTarget: { setPointerCapture(pointerId: number): void }
}

/** The press in progress on each touch surface element. */
const presses = new WeakMap<object, { pointerId: number; x: number; y: number }>()

/**
 * pointerdown: a press starts. Only the primary pointer's main button counts, so a second finger
 * is ignored. The surface captures the pointer, so a swipe that leaves the surface still ends on it.
 */
export function pressStart(event: PointerSample): void {
  if (!event.isPrimary || event.button !== 0) return
  presses.set(event.currentTarget, {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
  })
  event.currentTarget.setPointerCapture(event.pointerId)
}

/** pointerup: the press ends and sends what it was, once. Each press sends one input. */
export function pressEnd(event: PointerSample, send: (input: SurfaceInput) => void): void {
  const start = presses.get(event.currentTarget)
  if (!start || start.pointerId !== event.pointerId) return
  presses.delete(event.currentTarget)
  send(classify(event.clientX - start.x, event.clientY - start.y))
}

/** pointercancel: the browser took the pointer, so the press sends nothing. */
export function pressCancel(event: Pick<PointerSample, 'pointerId' | 'currentTarget'>): void {
  if (presses.get(event.currentTarget)?.pointerId === event.pointerId) {
    presses.delete(event.currentTarget)
  }
}
