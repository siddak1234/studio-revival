import type { Input } from '@studio/bridge'
import type { ReactElement } from 'react'
import { board } from './board.ts'
import { pressCancel, pressEnd, pressStart } from './gesture.ts'
import {
  BackIcon,
  ChevronIcon,
  HomeIcon,
  MinusIcon,
  PlayPauseIcon,
  PlusIcon,
  VoiceIcon,
} from './icons.tsx'
import { Sheet } from './Sheet.tsx'
import type { Mirror, SetSetting } from './start.ts'

export interface RemoteProps {
  /** True once the mirror has welcomed this remote (the Control protocol's hello, answered). */
  connected: boolean
  /** Sends one input to the mirror. */
  send: (input: Input) => void
  /** Whether the "Studio Mirror" sheet is open, and how to open or close it. */
  sheet?: boolean
  onSheet?: (open: boolean) => void
  /** Writes one of the mirror's settings, from the sheet: its calendar link. */
  setSetting?: SetSetting
  /** Sends a photo to the mirror, from the sheet's Upload Photos. */
  sendPhoto?: Mirror['sendPhoto']
}

/** The board's round buttons, in its order: "Back, Home, Play/pause and Voice" (plan p. 13). */
const roundButtons = [
  { label: 'Back', input: { action: 'back' }, Icon: BackIcon },
  { label: 'Home', input: { action: 'home' }, Icon: HomeIcon },
  { label: 'Play or pause', input: { action: 'playPause' }, Icon: PlayPauseIcon },
  { label: 'Voice', input: { action: 'voice' }, Icon: VoiceIcon },
] as const satisfies ReadonlyArray<{ label: string; input: Input; Icon: () => ReactElement }>

/**
 * The phone remote, drawn to the Remote board: "Touch surface; Back, Home, Play/pause and Voice;
 * Open Closet; volume" (plan p. 13). A pure function of its props; main.tsx holds the connection.
 */
export default function Remote({
  connected,
  send,
  sheet = false,
  onSheet,
  setSetting,
  sendPhoto,
}: RemoteProps) {
  return (
    <div style={board.frame}>
      <div style={board.header}>
        {/* Opens the sheet for what only the phone can bring in: photos and a calendar link. */}
        <button type="button" style={board.mirrorButton} onClick={() => onSheet?.(true)}>
          Studio Mirror
          <ChevronIcon />
        </button>
        {connected ? (
          <span style={board.connected}>Connected</span>
        ) : (
          <span style={board.notConnected}>Not connected</span>
        )}
      </div>
      <div
        style={board.surface}
        onPointerDown={pressStart}
        onPointerUp={(event) => pressEnd(event, send)}
        onPointerCancel={pressCancel}
      >
        <span style={board.surfaceLabel}>Swipe to move · tap to select</span>
      </div>
      <div style={board.roundRow}>
        {roundButtons.map(({ label, input, Icon }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            style={board.roundButton}
            onClick={() => send(input)}
          >
            <Icon />
          </button>
        ))}
      </div>
      <div style={board.bottomRow}>
        <button
          type="button"
          style={board.closetButton}
          onClick={() => send({ action: 'openApp', app: 'closet' })}
        >
          Open Closet
        </button>
        <div style={board.volume}>
          <button
            type="button"
            aria-label="Volume down"
            style={board.stepButton}
            onClick={() => send({ action: 'volumeDown' })}
          >
            <MinusIcon />
          </button>
          Volume
          <button
            type="button"
            aria-label="Volume up"
            style={board.stepButton}
            onClick={() => send({ action: 'volumeUp' })}
          >
            <PlusIcon />
          </button>
        </div>
      </div>
      {sheet ? (
        <Sheet
          onClose={() => onSheet?.(false)}
          connected={connected}
          setSetting={setSetting ?? (() => undefined)}
          {...(sendPhoto === undefined ? {} : { sendPhoto })}
        />
      ) : null}
    </div>
  )
}
