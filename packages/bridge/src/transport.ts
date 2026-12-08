/**
 * How a client reaches its host. glass-host serves both contracts over one local WebSocket server
 * (decision 12), so a real transport is a WebSocket; tests use memoryPair. The clients see only
 * this interface, which keeps the plan's "Swap GeckoView for an updated WebView, or the whole
 * host, and the UI is unaffected" (p. 6) a matter for this file.
 */
export interface Transport {
  /** Sends one message; a message sent after the connection ended is dropped, as on a socket. */
  send(message: unknown): void
  /** Subscribes to parsed incoming messages; returns an unsubscribe function. */
  onMessage(listener: (message: unknown) => void): () => void
  /** Subscribes to the end of the connection, from either side; returns an unsubscribe function. */
  onClose(listener: () => void): () => void
  close(): void
}

/** Opens a WebSocket to `url` and resolves once it is open. */
export function connectWebSocket(url: string, timeoutMs = 5000): Promise<Transport> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url)
    const messageListeners = new Set<(message: unknown) => void>()
    const closeListeners = new Set<() => void>()
    const timer = setTimeout(() => {
      // Reject first: closing may report the close at once, which would reject as
      // "could not connect".
      reject(new Error(`timed out connecting to ${url}`))
      socket.close()
    }, timeoutMs)
    socket.addEventListener('message', (event) => {
      // The contract carries JSON in text frames only (glass.schema.json).
      if (typeof event.data !== 'string') {
        socket.close()
        return
      }
      let message: unknown
      try {
        message = JSON.parse(event.data)
      } catch {
        return
      }
      for (const listener of [...messageListeners]) listener(message)
    })
    socket.addEventListener(
      'close',
      () => {
        clearTimeout(timer)
        // Before 'open' this is a failed connection; after it, the promise is already settled.
        reject(new Error(`could not connect to ${url}`))
        messageListeners.clear()
        for (const listener of [...closeListeners]) listener()
        closeListeners.clear()
      },
      { once: true },
    )
    socket.addEventListener(
      'open',
      () => {
        clearTimeout(timer)
        resolve({
          send: (message) => {
            if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
          },
          onMessage: (listener) => {
            messageListeners.add(listener)
            return () => messageListeners.delete(listener)
          },
          onClose: (listener) => {
            closeListeners.add(listener)
            return () => closeListeners.delete(listener)
          },
          close: () => socket.close(),
        })
      },
      { once: true },
    )
  })
}

interface End {
  messages: Set<(message: unknown) => void>
  closes: Set<() => void>
  /** Set when this end closes: it receives nothing more. */
  closed: boolean
}

/**
 * Two transports wired to each other, for tests, each behaving like a browser's WebSocket.
 * Delivery is asynchronous and in order: the end that closes receives nothing more, not even to a
 * listener added later, and the other end receives what was already sent to it before both ends
 * report the close. (A ws server socket still emits frames that arrive while it closes; hosts
 * that run on ws must ignore them themselves.)
 */
export function memoryPair(): [Transport, Transport] {
  let open = true
  const ends: [End, End] = [
    { messages: new Set(), closes: new Set(), closed: false },
    { messages: new Set(), closes: new Set(), closed: false },
  ]
  const make = (self: End, peer: End): Transport => ({
    send: (message) => {
      if (!open) return
      const copy: unknown = JSON.parse(JSON.stringify(message))
      queueMicrotask(() => {
        if (peer.closed) return
        for (const listener of [...peer.messages]) listener(copy)
      })
    },
    onMessage: (listener) => {
      self.messages.add(listener)
      return () => self.messages.delete(listener)
    },
    onClose: (listener) => {
      self.closes.add(listener)
      return () => self.closes.delete(listener)
    },
    close: () => {
      // This end receives nothing more, also when the other end closed first.
      self.closed = true
      self.messages.clear()
      if (!open) return
      open = false
      queueMicrotask(() => {
        for (const end of ends) {
          end.messages.clear()
          for (const listener of [...end.closes]) listener()
          end.closes.clear()
        }
      })
    },
  })
  return [make(ends[0], ends[1]), make(ends[1], ends[0])]
}
