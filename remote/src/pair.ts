import { ControlClient, connectWebSocket, type Transport } from '@studio/bridge'
import type { Link } from './link.ts'

/**
 * Opens the mirror's /remote socket and pairs with the link's token: the Control protocol's hello,
 * answered by welcome or denied (glass.schema.json). Resolves once the mirror welcomes the remote.
 * If the mirror refuses or does not answer, the socket is closed before the error is passed on.
 */
export async function pair(
  link: Link,
  open: (url: string) => Promise<Transport> = connectWebSocket,
): Promise<ControlClient> {
  const transport = await open(link.mirror)
  try {
    return await ControlClient.connect(transport, link.token)
  } catch (error) {
    transport.close()
    throw error
  }
}
