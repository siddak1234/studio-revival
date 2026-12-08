import { type CapabilityClient, memoryPair, type Transport } from '@studio/bridge'
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { connectShell } from '../src/connect.ts'

/**
 * A host for the shell: each socket it opens answers hello with `answer` (welcome by default),
 * and `drop()` closes the newest socket.
 */
function host(answer: () => object = () => ({ kind: 'welcome', version: 1 })) {
  const ends: Transport[] = []
  const open = vi.fn(async (_url: string) => {
    const [page, end] = memoryPair()
    end.onMessage((message) => {
      if ((message as { kind?: string }).kind === 'hello') end.send(answer())
    })
    ends.push(end)
    return page
  })
  return { open, drop: () => ends.at(-1)?.close() }
}

const settle = () => vi.advanceTimersByTimeAsync(0)

let logged: MockInstance<typeof console.error>
beforeEach(() => {
  vi.useFakeTimers()
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('connectShell', () => {
  it('draws the shell with the client once the host welcomes it, and without it after a drop', async () => {
    const mirror = host()
    const drawn: Array<CapabilityClient | null> = []
    const stop = connectShell({
      address: 'ws://x/ui',
      render: (c) => drawn.push(c),
      open: mirror.open,
      retryMs: 10,
    })
    await settle()
    expect(drawn).toHaveLength(1)
    expect(drawn[0]?.app).toBe('home')
    mirror.drop()
    await settle()
    expect(drawn.at(-1)).toBeNull()
    await vi.advanceTimersByTimeAsync(10)
    expect(drawn.at(-1)?.app).toBe('home')
    expect(mirror.open).toHaveBeenCalledTimes(2)
    expect(logged).not.toHaveBeenCalled()
    stop()
  })

  it('logs a host it cannot reach once per outage, and keeps trying', async () => {
    let attempts = 0
    const stop = connectShell({
      address: 'ws://x/ui',
      render: () => {},
      open: () => {
        attempts++
        return Promise.reject(new Error('could not connect'))
      },
      retryMs: 10,
    })
    await settle()
    await vi.advanceTimersByTimeAsync(30)
    expect(attempts).toBe(4)
    expect(logged).toHaveBeenCalledTimes(1)
    expect(logged.mock.calls[0]?.[0]).toBe('No Capability API host:')
    stop()
  })

  it('logs a refused hello as a refusal and does not try again', async () => {
    const mirror = host(() => ({ kind: 'denied', reason: 'version' }))
    const drawn: Array<CapabilityClient | null> = []
    connectShell({
      address: 'ws://x/ui',
      render: (c) => drawn.push(c),
      open: mirror.open,
      retryMs: 10,
    })
    await settle()
    await vi.advanceTimersByTimeAsync(100)
    expect(drawn).toEqual([null])
    expect(mirror.open).toHaveBeenCalledTimes(1)
    expect(logged).toHaveBeenCalledTimes(1)
    expect(logged.mock.calls[0]?.[0]).toBe('The Capability API host refused the shell:')
  })

  it('logs each outage once, and tries again every second by default', async () => {
    let away = true
    const mirror = host()
    const stop = connectShell({
      address: 'ws://x/ui',
      render: () => {},
      open: (url) => (away ? Promise.reject(new Error('could not connect')) : mirror.open(url)),
    })
    await settle()
    await vi.advanceTimersByTimeAsync(999)
    expect(logged).toHaveBeenCalledTimes(1)
    away = false
    await vi.advanceTimersByTimeAsync(1)
    expect(mirror.open).toHaveBeenCalledTimes(1)
    // A second outage: the connection drops and the host stays away.
    away = true
    mirror.drop()
    await settle()
    await vi.advanceTimersByTimeAsync(3000)
    expect(logged).toHaveBeenCalledTimes(2)
    expect(logged.mock.calls.map((call) => call[0])).toEqual([
      'No Capability API host:',
      'No Capability API host:',
    ])
    stop()
  })

  it('stop closes the connection, draws the shell without a client, and tries nothing more', async () => {
    const mirror = host()
    const drawn: Array<CapabilityClient | null> = []
    const stop = connectShell({
      address: 'ws://x/ui',
      render: (c) => drawn.push(c),
      open: mirror.open,
      retryMs: 10,
    })
    await settle()
    expect(drawn.at(-1)?.app).toBe('home')
    stop()
    await settle()
    await vi.advanceTimersByTimeAsync(100)
    expect(drawn.at(-1)).toBeNull()
    expect(mirror.open).toHaveBeenCalledTimes(1)
  })
})
