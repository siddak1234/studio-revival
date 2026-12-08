import type { Input } from '@studio/bridge'

export interface RemoteButton {
  label: string
  /** The KeyboardEvent.key that presses it; letters in lower case. */
  key: string
  /** The key as the panel shows it. */
  keyLabel: string
  input: Input
}

/**
 * The remote board's controls (plan p. 13), as buttons in the preview, each with its keyboard
 * shortcut. The real remote is the phone PWA built in Phase 3; this panel only drives the Mac
 * preview.
 */
export const remoteButtons: readonly RemoteButton[] = [
  { label: 'Up', key: 'ArrowUp', keyLabel: '↑', input: { action: 'up' } },
  { label: 'Down', key: 'ArrowDown', keyLabel: '↓', input: { action: 'down' } },
  { label: 'Left', key: 'ArrowLeft', keyLabel: '←', input: { action: 'left' } },
  { label: 'Right', key: 'ArrowRight', keyLabel: '→', input: { action: 'right' } },
  { label: 'Select', key: 'Enter', keyLabel: 'Enter', input: { action: 'select' } },
  { label: 'Back', key: 'Escape', keyLabel: 'Esc', input: { action: 'back' } },
  { label: 'Home', key: 'h', keyLabel: 'H', input: { action: 'home' } },
  { label: 'Play or pause', key: 'p', keyLabel: 'P', input: { action: 'playPause' } },
  { label: 'Voice', key: 'v', keyLabel: 'V', input: { action: 'voice' } },
  { label: 'Open Closet', key: 'c', keyLabel: 'C', input: { action: 'openApp', app: 'closet' } },
  { label: 'Volume down', key: '-', keyLabel: '-', input: { action: 'volumeDown' } },
  { label: 'Volume up', key: '=', keyLabel: '=', input: { action: 'volumeUp' } },
]

/** The input a key sends, if it is a button's shortcut. Letters work in either case. */
export function inputForKey(key: string): Input | undefined {
  const normalized = key.length === 1 ? key.toLowerCase() : key
  return remoteButtons.find((button) => button.key === normalized)?.input
}
