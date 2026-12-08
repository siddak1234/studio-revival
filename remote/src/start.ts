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
 * connected", logs why to the console and does not try again (README.md, Choices). A connection
 * that drops after the welcome is not seen yet (README.md, Not settled here). `open` opens the
 * mirror's socket. Resolves when it is done.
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
  render(true, (input) => client.send(input))
}
