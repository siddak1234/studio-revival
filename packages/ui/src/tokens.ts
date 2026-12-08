/**
 * Design tokens, measured from the Studio Mirror design canvas's Home view board (Main.dc.html,
 * read 2026-12-07), and two text styles from its Closet board (textStyles). The boards are the
 * visual spec (plan p. 11); change a value here only when the board changes.
 */
export const screen = {
  /** The panel's native portrait size (plan p. 11). */
  width: 1080,
  height: 1920,
  /** "Black is mirror": the panel adds light and cannot darken the reflection (plan p. 13). */
  background: '#000',
  foreground: '#fff',
} as const

export const font = {
  family: "'Inter', system-ui, sans-serif",
  /** Static weights only: GeckoView 143 on Android 6 turns off variable fonts (FUP3-17). */
  /** Light and regular are for the Apple-style screens' numerals and body text (apple.ts). */
  weights: { light: 300, regular: 400, medium: 500, semibold: 600, bold: 700 },
} as const

/**
 * Two text styles of the Closet board (Closet.dc.html, sha256 6c9d2e1e…): its title and its labels.
 * Closet draws them, and so does AppPlaceholder, a screen no board draws (Phase 0 choice).
 */
export const textStyles = {
  /** The board's title, "Closet": 48 px on 68 px, weight 700. */
  title: { fontSize: 48, lineHeight: '68px', fontWeight: font.weights.bold },
  /** The board's labels, "Color · Black" and "Size": 28 px, weight 500, 75% white. */
  label: { fontSize: 28, fontWeight: font.weights.medium, color: 'rgba(255,255,255,.75)' },
} as const

export const appIcon = {
  /** Width of the slot an icon and its label occupy; also the column pitch. */
  slotWidth: 186.4,
  diameter: 100,
  labelGap: 10,
  labelSize: 18,
  labelLineHeight: 22,
  highlight: 'linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,0) 48%)',
  glyphShadow: 'drop-shadow(0 2px 2.5px rgba(0,0,0,.2))',
  focusScale: 1.1,
} as const

/** Icon centres on the home view board: rows of 4, 5 and 4 (plan p. 12). */
export const homeGrid = {
  rows: [
    { y: 638.3, xs: [340.8, 527.2, 713.6, 900] },
    { y: 800, xs: [247.6, 434, 620.4, 806.8, 993.2] },
    { y: 961.7, xs: [340.8, 527.2, 713.6, 900] },
  ],
} as const

export const rail = {
  left: 36.8,
  top: 716,
  width: 64,
  height: 168,
  radius: 32,
  background: 'rgba(255,255,255,.14)',
  item: {
    size: 48,
    left: 8,
    tops: [8, 60, 112],
    /** The board draws Apps active and Store and Settings inactive, in these colours. */
    activeBackground: '#fff',
    activeGlyph: '#0b0b0c',
    glyph: '#fff',
  },
} as const

export const pageDots = {
  centerX: 620.4,
  top: 1073.7,
  gap: 10,
  size: 8,
  active: '#fff',
  inactive: 'rgba(255,255,255,.4)',
} as const

/**
 * Our own motion, not a copy of Apple's (plan p. 14). The board scales a focused icon over 0.2 s.
 */
export const motion = {
  focus: { duration: '0.2s', easing: 'ease' },
} as const
