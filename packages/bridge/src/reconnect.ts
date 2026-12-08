/** What keepConnected needs from a client: CapabilityClient and ControlClient both fit. */
export interface Connected {
  /**
   * Subscribes to the end of the client's connection and calls the listener once when it ends,
   * even if it ended before the call (keepConnected subscribes only after `connect` resolves).
   * Returns an unsubscribe function.
   */
  onClose(listener: () => void): () => void
  close(): void
}

export interface KeepConnectedOptions<C extends Connected> {
  /** Opens a connection and says hello; rejects when either fails. */
  connect: () => Promise<C>
  /** Called with each client once its connection is up. */
  connected: (client: C) => void
  /**
   * Called when a connection ends (`error` is null) and when an attempt fails (`error` is why).
   * `report` is true when it is worth logging: at the end of a connection, at the first failed
   * attempt of an outage, and at a final failure; false for the retries in between.
   */
  disconnected: (error: unknown, report: boolean) => void
  /** True for an error a retry would meet again, such as a refused hello: no retry follows. */
  isFinal?: (error: unknown) => boolean
  /** How long to wait before trying again, in milliseconds. */
  retryMs?: number
}

/**
 * Keeps a client connected to its host: connects, and after a failed attempt or the end of a
 * connection tries again every `retryMs`, until the returned `stop` is called or an attempt
 * fails with an error `isFinal` says will recur. `stop` also closes the current client.
 */
export function keepConnected<C extends Connected>(options: KeepConnectedOptions<C>): () => void {
  const { connect, connected, disconnected, isFinal = () => false, retryMs = 1000 } = options
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let current: C | null = null
  /** True until an attempt fails; a failure then starts an outage, which a connection ends. */
  let up = true

  const retry = () => {
    if (!stopped) timer = setTimeout(attempt, retryMs)
  }

  function attempt() {
    timer = undefined
    connect().then(
      (client) => {
        if (stopped) return client.close()
        current = client
        up = true
        connected(client)
        client.onClose(() => {
          // stop() clears current before it closes the client, so a stopped loop returns here.
          if (current !== client) return
          current = null
          disconnected(null, true)
          retry()
        })
      },
      (error: unknown) => {
        if (stopped) return
        const final = isFinal(error)
        disconnected(error, up || final)
        up = false
        if (!final) retry()
      },
    )
  }

  attempt()
  return () => {
    stopped = true
    if (timer !== undefined) clearTimeout(timer)
    const client = current
    current = null
    client?.close()
  }
}
