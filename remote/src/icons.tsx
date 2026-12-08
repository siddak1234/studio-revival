// From the Remote board on the Studio Mirror design canvas (Remote.dc.html, read 2026-12-07).
// The owner's original artwork: keep it as drawn, and never replace it with Apple artwork (CLAUDE.md).

/** The "Studio Mirror" button's chevron. */
export function ChevronIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

export function BackIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  )
}

export function HomeIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
      <path d="M12.9 3.3a1.4 1.4 0 0 0-1.8 0L2.9 10.2a.9.9 0 0 0 .58 1.6H5v7.4A1.8 1.8 0 0 0 6.8 21h2.9v-5.6h4.6V21h2.9a1.8 1.8 0 0 0 1.8-1.8v-7.4h1.52a.9.9 0 0 0 .58-1.6Z" />
    </svg>
  )
}

export function PlayPauseIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
      <path d="M4 5.2v13.6a.8.8 0 0 0 1.25.66L13 14.2V9.8L5.25 4.54A.8.8 0 0 0 4 5.2Z" />
      <rect x="14.6" y="5" width="2.4" height="14" rx="1" />
      <rect x="18.6" y="5" width="2.4" height="14" rx="1" />
    </svg>
  )
}

export function VoiceIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" fill="#fff" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  )
}

/** The Volume pill's minus. */
export function MinusIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
    </svg>
  )
}

/** The Volume pill's plus. */
export function PlusIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M12 5v14" />
    </svg>
  )
}
