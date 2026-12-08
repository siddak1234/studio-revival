import { font, textStyles } from '@studio/ui'
import type { CSSProperties } from 'react'

/**
 * The Closet board's values, as written in the board: Closet.dc.html on the Studio Mirror design
 * canvas (sha256 6c9d2e1e…, exported as docs/design/Closet.png). The wardrobe is its renderVals'
 * data, the styles its CSS. The boards are the visual spec (plan p. 11): change a value here only
 * when the board changes. The font weights are @studio/ui's tokens, which match the board's Inter
 * 500, 600 and 700, and the title and label styles are its textStyles, which the placeholder
 * screens take too. The font family comes from the shell's Screen, which also sets weight 500
 * where the board's root leaves 400; every text here sets its own weight, so that changes no
 * pixel. The board's state logic is in navigation.ts.
 */

export interface Category {
  label: string
  /** Each item's name and the short label its tile shows. */
  items: readonly (readonly [name: string, short: string])[]
  /** The tiles' garment glyph (one per category on the board), as an SVG path in a 24 x 24 box. */
  glyph: string
}

/** Four categories of four items (plan p. 12). */
export const categories: readonly Category[] = [
  {
    label: 'Dresses',
    items: [
      ['Wrap Dress', 'Wrap'],
      ['Slip Dress', 'Slip'],
      ['Shirt Dress', 'Shirt'],
      ['Knit Dress', 'Knit'],
    ],
    glyph: 'M9 3h1.6L12 6l1.4-3H15l-.6 4.2 1.4 2.3-1.2 1.2L19 20.5H5l4.4-9.8-1.2-1.2 1.4-2.3Z',
  },
  {
    label: 'Tops',
    items: [
      ['Crew Tee', 'Tee'],
      ['Tank Top', 'Tank'],
      ['Poplin Blouse', 'Blouse'],
      ['Knit Top', 'Knit'],
    ],
    glyph: 'M8.6 3.6 12 5.2l3.4-1.6 5 2.9-1.9 4.1-2.1-.9V20H7.6V9.7l-2.1.9-1.9-4.1Z',
  },
  {
    label: 'Bottoms',
    items: [
      ['Tailored Trouser', 'Trouser'],
      ['Straight Jean', 'Jean'],
      ['Pleated Short', 'Short'],
      ['Midi Skirt', 'Skirt'],
    ],
    glyph: 'M6.5 3.5h11l1.6 17h-5.2L12 9.6 10.1 20.5H4.9Z',
  },
  {
    label: 'Shoes',
    items: [
      ['Court Sneaker', 'Sneaker'],
      ['Ankle Boot', 'Boot'],
      ['Ballet Flat', 'Flat'],
      ['Slide Sandal', 'Sandal'],
    ],
    glyph:
      'M3.5 8.5h3.6l2.6 3.3 6.4 1.9a3.6 3.6 0 0 1 2.6 3.4v.7H3.5ZM3.5 18.8h15.2v.4a1.3 1.3 0 0 1-1.3 1.3H4.8a1.3 1.3 0 0 1-1.3-1.3Z',
  },
]

/** Five colours (plan p. 12). */
export const palette: readonly { label: string; hex: string }[] = [
  { label: 'Black', hex: '#1c1c1e' },
  { label: 'Navy', hex: '#26385e' },
  { label: 'Sage', hex: '#7d9a76' },
  { label: 'Clay', hex: '#c8613c' },
  { label: 'Bone', hex: '#e4dccf' },
]

/** Sizes XS to XL (plan p. 12). */
export const sizes: readonly string[] = ['XS', 'S', 'M', 'L', 'XL']

/** The board's price until the store is picked (decision 21). */
export const price = '[PRICE]'

/** The board's reset for every button: `button{font-family:inherit;cursor:pointer;border:none;color:#fff;background:none;padding:0}`. */
const button: CSSProperties = {
  fontFamily: 'inherit',
  cursor: 'pointer',
  border: 'none',
  color: '#fff',
  background: 'none',
  padding: 0,
}

/** The board's selected and unselected pills and tiles (renderVals' `on` and `off`). */
const on: CSSProperties = { background: '#fff', color: '#000' }
const off: CSSProperties = { background: 'rgba(255,255,255,.14)', color: '#fff' }

/** The board's focus style: `a:focus-visible,button:focus-visible{outline:4px solid #fff;outline-offset:5px}`. */
export const focusRing: CSSProperties = { outline: '4px solid #fff', outlineOffset: 5 }

/** The board's 75% white, its labels' colour: muted text, and the camera view's frame. */
const muted = textStyles.label.color

/** The board's `.bk`: one corner of the camera view's frame. */
const corner: CSSProperties = {
  position: 'absolute',
  width: 88,
  height: 88,
  border: `0 solid ${muted}`,
}

/** The top bar's and the camera view's translucent pills. */
const pill = 'rgba(255,255,255,.16)'

export const board = {
  /** The board's layer over its backdrop, without `mix-blend-mode:normal`, CSS's initial value. */
  layer: { position: 'absolute', inset: 0 },
  title: {
    position: 'absolute',
    left: 240,
    right: 240,
    top: 66,
    margin: 0,
    textAlign: 'center',
    ...textStyles.title,
    pointerEvents: 'none',
  },
  back: {
    position: 'absolute',
    left: 56,
    top: 56,
    width: 88,
    height: 88,
    borderRadius: '50%',
    background: pill,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraOn: {
    position: 'absolute',
    right: 56,
    top: 68,
    height: 64,
    padding: '0 26px',
    borderRadius: 32,
    background: pill,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    fontSize: 26,
    fontWeight: font.weights.semibold,
  },
  cameraDot: { width: 14, height: 14, borderRadius: '50%', background: '#4ade80' },
  topLeft: {
    ...corner,
    left: 56,
    top: 184,
    borderTopWidth: 6,
    borderLeftWidth: 6,
    borderTopLeftRadius: 44,
  },
  topRight: {
    ...corner,
    right: 56,
    top: 184,
    borderTopWidth: 6,
    borderRightWidth: 6,
    borderTopRightRadius: 44,
  },
  bottomLeft: {
    ...corner,
    left: 56,
    top: 1004,
    borderBottomWidth: 6,
    borderLeftWidth: 6,
    borderBottomLeftRadius: 44,
  },
  bottomRight: {
    ...corner,
    right: 56,
    top: 1004,
    borderBottomWidth: 6,
    borderRightWidth: 6,
    borderBottomRightRadius: 44,
  },
  cameraView: {
    position: 'absolute',
    left: 200,
    right: 200,
    top: 470,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
    textAlign: 'center',
  },
  cameraTitle: { fontSize: 40, lineHeight: '50px', fontWeight: font.weights.semibold },
  cameraText: { fontSize: 28, lineHeight: '40px', fontWeight: font.weights.medium, color: muted },
  tryingOn: {
    position: 'absolute',
    left: 92,
    top: 984,
    height: 64,
    padding: '0 28px',
    borderRadius: 32,
    background: pill,
    display: 'flex',
    alignItems: 'center',
    fontSize: 26,
    fontWeight: font.weights.semibold,
  },
  controls: {
    position: 'absolute',
    left: 40,
    right: 40,
    bottom: 40,
    boxSizing: 'border-box',
    borderRadius: 64,
    background: 'rgba(255,255,255,.12)',
    padding: '44px 48px 48px',
  },
  heading: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 48 },
  itemName: { fontSize: 40, fontWeight: font.weights.bold },
  price: { fontSize: 34, fontWeight: font.weights.semibold, color: muted },
  categoryRow: { marginTop: 26, display: 'flex', gap: 14 },
  itemRow: {
    marginTop: 24,
    display: 'grid',
    gridTemplateColumns: 'repeat(4,minmax(0,1fr))',
    gap: 20,
  },
  itemLabel: { fontSize: 24, fontWeight: font.weights.medium },
  colorRow: {
    marginTop: 28,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 70,
  },
  rowLabel: textStyles.label,
  swatches: { display: 'flex', gap: 14 },
  sizeRow: {
    marginTop: 22,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
  },
  sizeButtons: { display: 'flex', gap: 12 },
  actionRow: {
    marginTop: 34,
    display: 'grid',
    gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
    gap: 24,
  },
} as const satisfies Record<string, CSSProperties>

/** A category pill, selected or not. */
export const categoryButton = (selected: boolean): CSSProperties => ({
  ...button,
  height: 64,
  padding: '0 30px',
  borderRadius: 32,
  fontSize: 27,
  fontWeight: font.weights.semibold,
  ...(selected ? on : off),
})

/** An item tile, selected or not. */
export const itemButton = (selected: boolean): CSSProperties => ({
  ...button,
  height: 168,
  borderRadius: 36,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  ...(selected ? on : off),
})

/** An item tile's glyph colour: black on the selected (white) tile, else white. */
export const itemInk = (selected: boolean) => (selected ? '#000' : '#fff')

/** A colour's ring: white around the selected colour, else transparent. */
export const swatchRing = (selected: boolean): CSSProperties => ({
  ...button,
  display: 'block',
  boxSizing: 'border-box',
  width: 70,
  height: 70,
  padding: 6,
  borderRadius: '50%',
  border: `3px solid ${selected ? '#fff' : 'transparent'}`,
})

/** A colour's dot. */
export const swatchDot = (hex: string): CSSProperties => ({
  display: 'block',
  width: '100%',
  height: '100%',
  borderRadius: '50%',
  background: hex,
  boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.6)',
})

/** A size pill, selected or not. */
export const sizeButton = (selected: boolean): CSSProperties => ({
  ...button,
  width: 84,
  height: 64,
  borderRadius: 32,
  fontSize: 26,
  fontWeight: font.weights.semibold,
  ...(selected ? on : off),
})

/** Bring It to Me and Order, in the board's order. Neither does anything yet (decision 21). */
export const actions: readonly { label: string; style: CSSProperties }[] = [
  {
    label: 'Bring It to Me',
    style: {
      ...button,
      height: 108,
      borderRadius: 54,
      background: 'rgba(255,255,255,.18)',
      fontSize: 34,
      fontWeight: font.weights.bold,
    },
  },
  {
    label: 'Order',
    style: {
      ...button,
      height: 108,
      borderRadius: 54,
      background: '#e9553a',
      fontSize: 34,
      fontWeight: font.weights.bold,
    },
  },
]
