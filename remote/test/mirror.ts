import type { Transport } from '@studio/bridge'
import { expect } from 'vitest'
import { isControlMessage } from './contract.ts'

/**
 * A mirror's /remote endpoint over a memory pair: it checks every message against the schema and
 * answers hello with `answer`, or not at all when `answer` is null. Returns what it received.
 */
export function mirror(host: Transport, answer: unknown = { kind: 'welcome', version: 1 }) {
  const received: unknown[] = []
  host.onMessage((message) => {
    received.push(message)
    expect(isControlMessage(message), JSON.stringify(isControlMessage.errors)).toBe(true)
    if ((message as { kind: string }).kind === 'hello' && answer !== null) {
      expect(isControlMessage(answer), JSON.stringify(isControlMessage.errors)).toBe(true)
      host.send(answer)
    }
  })
  return received
}

/** Wraps a transport to record whether it was closed. */
export function watched(transport: Transport) {
  const state = { closed: false }
  const wrapped: Transport = {
    ...transport,
    close: () => {
      state.closed = true
      transport.close()
    },
  }
  return { transport: wrapped, state }
}
