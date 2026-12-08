import type { CSSProperties } from 'react'
import { font } from './tokens.ts'

/**
 * Tokens for the Apple-style screens the owner chose on 2026-12-08 (docs/plan/README.md): visionOS
 * for the system's own screens, iPhone-style layouts inside each app, on black so the mirror stays
 * a mirror. The colours are Apple's published dark-mode system colours and the type ramp is iOS's
 * default, from Apple's Human Interface Guidelines. Inter stands in for SF Pro, which is licensed
 * for Apple devices only. Each screen is compared with reference images kept out of git
 * (.references/).
 */

/** iPhone points to the window's pixels: the window is 920 px wide, an iPhone about 400 points. */
export const POINT = 2.3

/** `points` in the window's pixels, to a tenth of a pixel. */
export function pt(points: number): number {
  return Math.round(points * POINT * 10) / 10
}

/**
 * The window an app opens in, as visionOS shows an iPhone app: portrait, centred across the panel,
 * with the window bar and close button visionOS draws below every window.
 */
export const appWindow = {
  left: 80,
  top: 110,
  width: 920,
  height: 1560,
  radius: 80,
  /** Faint, so the reflection shows through: the window lights only what it must. */
  fill: 'rgba(120,120,128,.12)',
  edge: 'rgba(255,255,255,.16)',
  padding: pt(20),
  bar: { width: 180, height: 14, gap: 30, fill: 'rgba(255,255,255,.5)' },
  close: { size: 44, gap: 24, fill: 'rgba(255,255,255,.2)' },
} as const

/** Apple's dark-mode system colours (Human Interface Guidelines, Color). */
export const color = {
  label: '#fff',
  secondaryLabel: 'rgba(235,235,245,.6)',
  tertiaryLabel: 'rgba(235,235,245,.3)',
  separator: 'rgba(84,84,88,.6)',
  fill: 'rgba(120,120,128,.36)',
  secondaryFill: 'rgba(120,120,128,.32)',
  tertiaryFill: 'rgba(118,118,128,.24)',
  blue: '#0a84ff',
  red: '#ff453a',
  orange: '#ff9f0a',
  yellow: '#ffd60a',
  green: '#30d158',
  teal: '#40c8e0',
  cyan: '#64d2ff',
  indigo: '#5e5ce6',
  purple: '#bf5af2',
  pink: '#ff375f',
  gray: '#8e8e93',
} as const

/** The glass the controls are made of, drawn on black: a light fill and a lighter top edge. */
export const glass = {
  card: {
    background: 'rgba(120,120,128,.16)',
    boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,.12)',
    borderRadius: pt(22),
  },
  control: {
    background: 'rgba(120,120,128,.26)',
    boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,.14)',
  },
} as const satisfies Record<string, CSSProperties>

function textStyle(size: number, line: number, weight: number): CSSProperties {
  return { fontSize: pt(size), lineHeight: `${pt(line)}px`, fontWeight: weight }
}

/** iOS's default type ramp (Human Interface Guidelines, Typography), in the window's pixels. */
export const type = {
  largeTitle: textStyle(34, 41, font.weights.bold),
  title1: textStyle(28, 34, font.weights.regular),
  title2: textStyle(22, 28, font.weights.regular),
  title3: textStyle(20, 25, font.weights.regular),
  headline: textStyle(17, 22, font.weights.semibold),
  body: textStyle(17, 22, font.weights.regular),
  callout: textStyle(16, 21, font.weights.regular),
  subhead: textStyle(15, 20, font.weights.regular),
  footnote: textStyle(13, 18, font.weights.regular),
  caption1: textStyle(12, 16, font.weights.regular),
  caption2: textStyle(11, 13, font.weights.regular),
} as const satisfies Record<string, CSSProperties>

/**
 * Where the phone remote's focus is: a white ring around the control, as visionOS lights what the
 * eyes rest on. An outline, so it adds to a control's own shadow and follows its corners.
 */
export function focusRing(focused: boolean): CSSProperties {
  return focused ? { outline: '4px solid rgba(255,255,255,.92)', outlineOffset: 4 } : {}
}

/** Numerals drawn large and thin, as iOS draws a temperature or a timer. */
export function numerals(size: number): CSSProperties {
  return {
    fontSize: pt(size),
    lineHeight: 1,
    fontWeight: font.weights.light,
    fontVariantNumeric: 'tabular-nums',
    letterSpacing: '-0.02em',
  }
}
