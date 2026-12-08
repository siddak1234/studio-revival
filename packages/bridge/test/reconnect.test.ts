import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CapabilityClient, CapabilityDeniedError } from '../src/capability-client.ts'
import { keepConnected } from '../src/reconnect.ts'
import { memoryPair, type Transport } from '../src/transport.ts'

/** A host end that welcomes each hello; `close()` drops its current connection. */
function host() {
  let current: Transport | null = null
  const hellos: unknown[] = []
  return {
    hellos,
    /** Opens a new connection to this host, as connectWebSocket would. */
    open(): Transport {
      const [ui, end] = memoryPair()
      current = end
      end.onMessage((message) => {
        hellos.push(message)
        end.send({ kind: 'welcome', version: 1 })
      })
      return ui
    },
    close() {
      current?.close()
    },
  }
}

/** Lets queued promise callbacks and microtasks run. */
const settle = () => vi.advanceTimersByTimeAsync(0)

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('keepConnected', () => {
  it('connects, and after the connection ends tries again once retryMs has passed', async () => {
    const mirror = host()
    const events: string[] = []
    const stop = keepConnected({
      connect: () => CapabilityClient.connect(mirror.open(), 'home'),
      connected: () => events.push('up'),
      disconnected: (error, report) => events.push(`down ${String(error)} ${report}`),
      retryMs: 1000,
    })
    await settle()
    expect(events).toEqual(['up'])
    mirror.close()
    await settle()
    expect(events).toEqual(['up', 'down null true'])
    await vi.advanceTimersByTimeAsync(999)
    expect(mirror.hellos).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(events).toEqual(['up', 'down null true', 'up'])
    expect(mirror.hellos).toHaveLength(2)
    stop()
  })

  it('reports the first failed attempt of an outage, retries quietly, and reports again after a connection', async () => {
    const mirror = host()
    let fail = true
    const reports: boolean[] = []
    let ups = 0
    const stop = keepConnected({
      connect: () =>
        fail
          ? Promise.reject(new Error('could not connect'))
          : CapabilityClient.connect(mirror.open(), 'home'),
      connected: () => ups++,
      disconnected: (error, report) => {
        if (error !== null) reports.push(report)
      },
      retryMs: 10,
    })
    await settle()
    await vi.advanceTimersByTimeAsync(10)
    await vi.advanceTimersByTimeAsync(10)
    expect(reports).toEqual([true, false, false])
    fail = false
    await vi.advanceTimersByTimeAsync(10)
    expect(ups).toBe(1)
    fail = true
    mirror.close()
    await settle()
    await vi.advanceTimersByTimeAsync(10)
    expect(reports).toEqual([true, false, false, true])
    stop()
  })

  it('stops after an error isFinal names, and reports it', async () => {
    let attempts = 0
    const reports: Array<[unknown, boolean]> = []
    keepConnected({
      connect: () => {
        attempts++
        return Promise.reject(
          attempts === 1 ? new Error('could not connect') : new CapabilityDeniedError('version'),
        )
      },
      connected: () => {},
      disconnected: (error, report) => reports.push([error, report]),
      isFinal: (error) => error instanceof CapabilityDeniedError,
      retryMs: 10,
    })
    await settle()
    await vi.advanceTimersByTimeAsync(10)
    await vi.advanceTimersByTimeAsync(100)
    expect(attempts).toBe(2)
    expect(reports.map(([, report]) => report)).toEqual([true, true])
    expect(reports[1]?.[0]).toBeInstanceOf(CapabilityDeniedError)
  })

  it('stop cancels a pending retry and closes the current client', async () => {
    const mirror = host()
    let attempts = 0
    const seen: { client: CapabilityClient | null } = { client: null }
    const stop = keepConnected({
      connect: () => {
        attempts++
        return CapabilityClient.connect(mirror.open(), 'home')
      },
      connected: (client) => {
        seen.client = client
      },
      disconnected: () => {},
      retryMs: 10,
    })
    await settle()
    expect(seen.client).not.toBeNull()
    let closed = false
    seen.client?.onClose(() => {
      closed = true
    })
    stop()
    await settle()
    expect(closed).toBe(true)
    await vi.advanceTimersByTimeAsync(100)
    expect(attempts).toBe(1)
  })
})
