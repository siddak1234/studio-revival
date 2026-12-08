import {
  type ControlClient,
  connectWebSocket,
  type Input,
  type NewPhoto,
  type Photo,
  type SettingKey,
  type Transport,
} from '@studio/bridge'
import { readLink } from './link.ts'
import { pair } from './pair.ts'

/** Writes one of the mirror's settings, or clears it with null (ControlClient.setSetting). */
export type SetSetting = (key: SettingKey, value: string | null) => void

/** What the remote draws with: whether the mirror has welcomed it, and where its controls go. */
export interface Mirror {
  /** True once the mirror has welcomed this remote (the Control protocol's hello, answered). */
  connected: boolean
  /** Sends one input to the mirror. */
  send: (input: Input) => void
  setSetting: SetSetting
  /** Sends a photo to the mirror, and resolves once the mirror keeps it (ControlClient.sendPhoto). */
  sendPhoto: (photo: NewPhoto) => Promise<Photo>
  /** Calls `listener` with each photo the mirror sends the phone; returns an unsubscribe function. */
  onPhoto: (listener: (photo: Photo, jpeg: Uint8Array) => void) => () => void
}

/** Draws the remote with `mirror`. */
export type Render = (mirror: Mirror) => void

/** Where input goes while the remote is not connected. */
const nowhere = () => undefined

/** The mirror while the remote is not connected: nothing goes to it, and nothing comes. */
const away: Mirror = {
  connected: false,
  send: nowhere,
  setSetting: nowhere,
  sendPhoto: () => Promise.reject(new Error('the remote is not connected to the mirror')),
  onPhoto: () => nowhere,
}

/**
 * Connects the remote and says what to draw; main.tsx draws it. It draws "Not connected" at once,
 * with input going nowhere, then reads the link from `search`, the remote's query string. Once the
 * mirror welcomes the remote, it draws "Connected", with each input and setting sent to the mirror. With no
 * usable link, or when the socket fails or the mirror refuses or does not answer, it stays "Not
 * connected", logs why to the console and does not try again (README.md, Choices). If the
 * connection later drops, it draws "Not connected" again, with input going nowhere, and logs it.
 * `open` opens the mirror's socket. Resolves once the remote is connected, or has given up.
 */
export async function start(
  search: string,
  render: Render,
  open: (url: string) => Promise<Transport> = connectWebSocket,
): Promise<void> {
  render(away)
  const link = readLink(search)
  if (!link) {
    console.error(
      "Not connected: the remote's address needs ?mirror=<the mirror's /remote WebSocket URL>&token=<pairing token>",
    )
    return
  }
  let client: ControlClient
  try {
    client = await pair(link, open)
  } catch (error) {
    console.error('Not connected to the mirror:', error)
    return
  }
  let connected = true
  client.onClose(() => {
    connected = false
    console.error('Not connected to the mirror:', 'the connection ended')
    render(away)
  })
  // A press drawn before the "Not connected" redraw lands goes nowhere too.
  render({
    connected: true,
    send: (input) => {
      if (connected) client.send(input)
    },
    setSetting: (key, value) => {
      if (connected) client.setSetting(key, value)
    },
    sendPhoto: (photo) => (connected ? client.sendPhoto(photo) : away.sendPhoto(photo)),
    onPhoto: (listener) => client.onPhoto(listener),
  })
}
