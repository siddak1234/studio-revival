import type { Input } from '@studio/bridge'

/**
 * The remote board's controls (plan p. 13), as buttons in the preview. The real remote is the
 * phone PWA built in Phase 3; this panel only drives the Mac preview.
 */
export const remoteButtons: ReadonlyArray<{ label: string; key: string; input: Input }> = [
  { label: 'Up', key: '↑', input: { action: 'up' } },
  { label: 'Down', key: '↓', input: { action: 'down' } },
  { label: 'Left', key: '←', input: { action: 'left' } },
  { label: 'Right', key: '→', input: { action: 'right' } },
  { label: 'Select', key: 'Enter', input: { action: 'select' } },
  { label: 'Back', key: 'Esc', input: { action: 'back' } },
  { label: 'Home', key: 'H', input: { action: 'home' } },
  { label: 'Play or pause', key: 'P', input: { action: 'playPause' } },
  { label: 'Voice', key: 'V', input: { action: 'voice' } },
  { label: 'Open Closet', key: 'C', input: { action: 'openApp', app: 'closet' } },
  { label: 'Volume down', key: '-', input: { action: 'volumeDown' } },
  { label: 'Volume up', key: '=', input: { action: 'volumeUp' } },
]

/** Keyboard shortcuts for the buttons above, by KeyboardEvent.key. */
export const keyInputs: Readonly<Record<string, Input>> = {
  ArrowUp: { action: 'up' },
  ArrowDown: { action: 'down' },
  ArrowLeft: { action: 'left' },
  ArrowRight: { action: 'right' },
  Enter: { action: 'select' },
  Escape: { action: 'back' },
  h: { action: 'home' },
  p: { action: 'playPause' },
  v: { action: 'voice' },
  c: { action: 'openApp', app: 'closet' },
  '-': { action: 'volumeDown' },
  '=': { action: 'volumeUp' },
}
