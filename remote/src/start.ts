import { type ControlClient, connectWebSocket, type Input, type Transport } from '@studio/bridge'
import { readLink } from './link.ts'
import { pair } from './pair.ts'

/** Draws the remote: whether the mirror has welcomed it, and where a control's input goes. */
export type Render = (connected: boolean, send: (input: Input) => void) => void

/** Where input goes while the remote is not connected. */
const nowhere = () => undefined

/**
 * Connects the remote and says what to draw; main.tsx draws it. It draws "Not connected" at once,
 * with input going nowhere, then reads the link from `search`, the remote's query string. Once the
 * mirror welcomes the remote, it draws "Connected", with each input sent to the mirror. With no
 * usable link, or when the socket fails or the mirror refuses or does not answer, it stays "Not
 * connected", logs why to the console and does not try again (README.md, Choices). If the
 * connection later drops, or the mirror refuses the remote after the welcome, it draws "Not
 * connected" again, with input going nowhere, and logs why. `open` opens the mirror's socket.
 * Resolves once the remote is connected, or has given up.
 */
export async function start(
  search: string,
  render: Render,
  open: (url: string) => Promise<Transport> = connectWebSocket,
): Promise<void> {
  render(false, nowhere)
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
  client.onClose((reason) => {
    connected = false
    console.error(
      'Not connected to the mirror:',
      reason === null ? 'the connection ended' : `the mirror refused the remote: ${reason}`,
    )
    render(false, nowhere)
  })
  // A press drawn before the "Not connected" redraw lands goes nowhere too.
  render(true, (input) => {
    if (connected) client.send(input)
  })
}
