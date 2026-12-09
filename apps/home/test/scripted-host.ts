import { CapabilityClient, type CapabilityTopic, memoryPair } from '@studio/bridge'

/** A request as the host received it from the shell. */
export interface Received {
  id: string
  capability: string
  op: string
  args?: Record<string, unknown>
}

/**
 * A host for the shell's own connection, played by the test: it welcomes the shell, keeps each
 * request until the test answers or fails it, oldest first, and tells of an event when the test
 * says. The shell's side is a real CapabilityClient, over a memory transport, which delivers
 * asynchronously, as a socket does.
 */
export async function scriptedHost() {
  const [page, end] = memoryPair()
  const received: Received[] = []
  const waiting: Received[] = []
  end.onMessage((message) => {
    const { kind, ...request } = message as { kind: string } & Received
    if (kind === 'hello') end.send({ kind: 'welcome', version: 1 })
    else if (kind === 'request') {
      received.push(request)
      waiting.push(request)
    }
  })
  const client = await CapabilityClient.connect(page, 'home')
  const oldest = () => {
    const request = waiting.shift()
    if (request === undefined) throw new Error('the shell has sent no request to answer')
    return request
  }
  return {
    client,
    /** Every request the shell has sent, in order. */
    received,
    /** Answers the oldest request not yet answered with `result`. */
    answer: (result: object) => {
      const { id, capability, op } = oldest()
      end.send({ kind: 'response', id, ok: true, capability, op, result })
    },
    /** Fails the oldest request not yet answered. */
    fail: (code: string, message: string) =>
      end.send({ kind: 'response', id: oldest().id, ok: false, error: { code, message } }),
    /** Tells the shell of an event. */
    tell: (topic: CapabilityTopic, data: object) => end.send({ kind: 'event', topic, data }),
  }
}
