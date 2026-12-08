import {
  CapabilityClient,
  CapabilityDeniedError,
  connectWebSocket,
  keepConnected,
  type Transport,
} from '@studio/bridge'

export interface ConnectShellOptions {
  /** The Capability API address the host gave the page (?bridge=). */
  address: string
  /** Draws the shell with the connected client, or with none while there is no connection. */
  render: (client: CapabilityClient | null) => void
  /** Opens the socket; tests pass a memory transport. */
  open?: (url: string) => Promise<Transport>
  retryMs?: number
}

/**
 * Joins the host as the shell, and again whenever the connection ends (keepConnected). A refused
 * hello is logged as a refusal and not retried; a host that cannot be reached is logged once per
 * outage. Returns a function that stops it: it closes the connection and draws the shell without
 * a client.
 */
export function connectShell(options: ConnectShellOptions): () => void {
  const { address, render, open = connectWebSocket } = options
  const stop = keepConnected({
    connect: async () => CapabilityClient.connect(await open(address), 'home'),
    connected: render,
    disconnected: (error, report) => {
      render(null)
      if (error instanceof CapabilityDeniedError) {
        console.error('The Capability API host refused the shell:', error)
      } else if (error !== null && report) {
        console.error('No Capability API host:', error)
      }
    },
    isFinal: (error) => error instanceof CapabilityDeniedError,
    ...(options.retryMs === undefined ? {} : { retryMs: options.retryMs }),
  })
  return () => {
    stop()
    render(null)
  }
}
