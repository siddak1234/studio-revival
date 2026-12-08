// From the Closet board on the Studio Mirror design canvas (Closet.dc.html, sha256 6c9d2e1e…).
// The owner's original artwork: keep it as drawn, and never replace it with Apple artwork (CLAUDE.md).

/** The back arrow in the top bar. */
export function BackGlyph() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.5 5 7.5 12l7 7" />
    </svg>
  )
}

/** The camera in the middle of the camera view. */
export function CameraGlyph() {
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 24 24"
      fill="#fff"
      fillOpacity=".85"
      aria-hidden="true"
    >
      <rect x="2.5" y="6" width="13" height="12" rx="3" />
      <path d="M17 10.2l3.6-2.3a.9.9 0 0 1 1.4.76v6.68a.9.9 0 0 1-1.4.76L17 13.8Z" />
    </svg>
  )
}

/** An item tile's garment: the category's path (board.ts), filled with the tile's ink. */
export function GarmentGlyph({ path, ink }: { path: string; ink: string }) {
  return (
    <svg width="76" height="76" viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} fill={ink} />
    </svg>
  )
}
