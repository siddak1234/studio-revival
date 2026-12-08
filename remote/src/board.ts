import { font } from '@studio/ui'
import type { CSSProperties } from 'react'

/**
 * The Remote board's values, as written in the board (Remote.dc.html on the Studio Mirror design
 * canvas, read 2026-12-07; drawn at 390x844). The boards are the visual spec (plan p. 11): change a
 * value here only when the board changes. The font family and weights are @studio/ui's tokens,
 * which match the board's Inter 500 and 600.
 */

const pill = 'rgba(255,255,255,.14)'
/** The touch surface's label colour, also used for "Not connected", which the board does not draw. */
const muted = 'rgba(255,255,255,.6)'

/** The board's reset for every button: `button{font-family:inherit;border:none;cursor:pointer;color:#fff;padding:0}`. */
const button: CSSProperties = {
  fontFamily: 'inherit',
  border: 'none',
  cursor: 'pointer',
  color: '#fff',
  padding: 0,
}

export const board = {
  /**
   * The board's frame, minus its fixed 390x844: the remote fills the phone's viewport, and the
   * board's own flex and grid layout take up the difference (README.md, Choices).
   */
  frame: {
    height: '100%',
    boxSizing: 'border-box',
    background: '#000',
    fontFamily: font.family,
    color: '#fff',
    padding: '60px 24px 34px',
    display: 'flex',
    flexDirection: 'column',
  },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  mirrorButton: {
    ...button,
    height: 40,
    padding: '0 16px',
    borderRadius: 20,
    background: pill,
    fontSize: 16,
    fontWeight: font.weights.semibold,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  connected: { fontSize: 14, color: '#4ade80', fontWeight: font.weights.semibold },
  notConnected: { fontSize: 14, color: muted, fontWeight: font.weights.semibold },
  /**
   * Two properties the board cannot draw, each so that every swipe reaches the remote. Without
   * touch-action: none, the browser takes a finger's swipe as a pan and cancels the press. Without
   * user-select: none, a mouse swipe across the label selects it, and a later swipe that starts on
   * the selection can drag the text instead. WebKit (Safari, and other browsers on iPhone) ignores
   * the unprefixed user-select, so it is also set as -webkit-user-select (README.md, Choices).
   */
  surface: {
    marginTop: 22,
    flex: 1,
    borderRadius: 36,
    background: 'rgba(255,255,255,.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    touchAction: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
  },
  surfaceLabel: { fontSize: 15, fontWeight: font.weights.medium, color: muted },
  roundRow: {
    marginTop: 26,
    display: 'grid',
    gridTemplateColumns: 'repeat(4,minmax(0,1fr))',
    justifyItems: 'center',
  },
  /** The board's `.rb`. */
  roundButton: {
    ...button,
    width: 64,
    height: 64,
    borderRadius: 32,
    background: pill,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomRow: {
    marginTop: 26,
    display: 'grid',
    gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
    gap: 12,
  },
  closetButton: {
    ...button,
    height: 56,
    borderRadius: 28,
    background: pill,
    fontSize: 16,
    fontWeight: font.weights.semibold,
  },
  volume: {
    height: 56,
    boxSizing: 'border-box',
    borderRadius: 28,
    background: pill,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 6px',
    fontSize: 16,
    fontWeight: font.weights.semibold,
  },
  /** The board's `.st`. */
  stepButton: {
    ...button,
    width: 44,
    height: 44,
    borderRadius: 22,
    background: 'rgba(255,255,255,.16)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
} as const satisfies Record<string, CSSProperties>
