import {
  ControlClient,
  ControlDeniedError,
  connectWebSocket,
  keepConnected,
  type Transport,
} from '@studio/bridge'

export interface RemoteStatus {
  text: string
  connected: boolean
}

export interface LinkRemoteOptions {
  /** The host's /remote address: the mock host's, or the one the harness's query names. */
  url: string
  pairingToken: string
  /** Gets the status the panel shows. */
  show: (status: RemoteStatus) => void
  /** Gets the client while it is connected, and null otherwise. */
  use: (client: ControlClient | null) => void
  /** Opens the socket; tests pass a memory transport. */
  open?: (url: string) => Promise<Transport>
  retryMs?: number
}

/**
 * Pairs the dev remote with the host, and again whenever the connection ends (keepConnected).
 * A refused hello shows "Refused" and its reason, is logged as a refusal and is not retried; a host
 * that cannot be reached shows "Not connected" and is logged once per outage. Returns a function
 * that stops it: it closes the connection, drops the client and shows "Not connected".
 */
export function linkRemote(options: LinkRemoteOptions): () => void {
  const { url, pairingToken, show, use, open = connectWebSocket } = options
  const stop = keepConnected({
    connect: async () => ControlClient.connect(await open(url), pairingToken),
    connected: (client) => {
      use(client)
      show({ text: 'Connected', connected: true })
    },
    disconnected: (error, report) => {
      use(null)
      if (error instanceof ControlDeniedError) {
        show({ text: `Refused: ${error.reason}`, connected: false })
        console.error('The Control protocol host refused the dev remote:', error)
        return
      }
      show({ text: 'Not connected', connected: false })
      if (error !== null && report) console.error('No Control protocol host:', error)
    },
    isFinal: (error) => error instanceof ControlDeniedError,
    ...(options.retryMs === undefined ? {} : { retryMs: options.retryMs }),
  })
  return () => {
    stop()
    use(null)
    show({ text: 'Not connected', connected: false })
  }
}
