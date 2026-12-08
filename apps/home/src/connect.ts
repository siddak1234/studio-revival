import {
  CapabilityClient,
  CapabilityDeniedError,
  connectWebSocket,
  keepConnected,
  type Transport,
} from '@studio/bridge'

export interface ConnectOptions {
  /** The Capability API address the host gave the page (?bridge=). */
  address: string
  /** Draws with the connected client, or with none while there is no connection. */
  render: (client: CapabilityClient | null) => void
  /** Opens the socket; tests pass a memory transport. */
  open?: (url: string) => Promise<Transport>
  retryMs?: number
}

/**
 * Joins the host as `app`, whose hello names it, so the host serves it what its manifest lists, and
 * joins again whenever the connection ends (keepConnected). A refused hello is logged as a refusal
 * and not retried; a host that cannot be reached is logged once per outage. Returns a function
 * that stops it: it closes the connection and draws without a client.
 */
export function connectAs(app: string, options: ConnectOptions): () => void {
  const { address, render, open = connectWebSocket } = options
  const who = app === 'home' ? 'the shell' : app
  const stop = keepConnected({
    connect: async () => CapabilityClient.connect(await open(address), app),
    connected: render,
    disconnected: (error, report) => {
      render(null)
      if (error instanceof CapabilityDeniedError) {
        console.error(`The Capability API host refused ${who}:`, error)
      } else if (error !== null && report) {
        console.error(`No Capability API host for ${who}:`, error)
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

/** Joins the host as the shell, the home view, whose socket carries the phone remote's input. */
export const connectShell = (options: ConnectOptions) => connectAs('home', options)
