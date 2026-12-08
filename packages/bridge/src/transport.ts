/**
 * How a client reaches its host. The UI talks to glass-host's local WebSocket server (decision 12);
 * nothing above this interface knows which engine or which socket carries the messages, which is
 * what keeps "swap the engine and the UI is unaffected" (plan p. 6) true.
 */
export interface Transport {
  send(message: unknown): void
  /** Subscribes to parsed incoming messages; returns an unsubscribe function. */
  onMessage(listener: (message: unknown) => void): () => void
  close(): void
}

/** Opens a WebSocket to `url` and resolves once it is open. */
export function connectWebSocket(url: string, timeoutMs = 5000): Promise<Transport> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url)
    const listeners = new Set<(message: unknown) => void>()
    const timer = setTimeout(() => {
      socket.close()
      reject(new Error(`timed out connecting to ${url}`))
    }, timeoutMs)
    socket.addEventListener('message', (event) => {
      if (typeof event.data !== 'string') return
      let message: unknown
      try {
        message = JSON.parse(event.data)
      } catch {
        return
      }
      for (const listener of listeners) listener(message)
    })
    socket.addEventListener(
      'open',
      () => {
        clearTimeout(timer)
        resolve({
          send: (message) => socket.send(JSON.stringify(message)),
          onMessage: (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
          },
          close: () => socket.close(),
        })
      },
      { once: true },
    )
    socket.addEventListener(
      'error',
      () => {
        clearTimeout(timer)
        reject(new Error(`could not connect to ${url}`))
      },
      { once: true },
    )
  })
}

/** Two transports wired to each other, for tests. Delivery is asynchronous, like a socket. */
export function memoryPair(): [Transport, Transport] {
  const make = (peer: () => Set<(message: unknown) => void>) => {
    const listeners = new Set<(message: unknown) => void>()
    const transport: Transport = {
      send: (message) => {
        const copy: unknown = JSON.parse(JSON.stringify(message))
        queueMicrotask(() => {
          for (const listener of peer()) listener(copy)
        })
      },
      onMessage: (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
      close: () => listeners.clear(),
    }
    return { transport, listeners }
  }
  const a = make(() => b.listeners)
  const b = make(() => a.listeners)
  return [a.transport, b.transport]
}
