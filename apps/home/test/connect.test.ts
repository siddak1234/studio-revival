import { type CapabilityClient, memoryPair, type Transport } from '@studio/bridge'
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { connectAs, connectShell } from '../src/connect.ts'

/**
 * A host for the shell: each socket it opens answers hello with `answer` (welcome by default),
 * `drop()` closes the newest socket, and `closes()` counts the sockets that have ended.
 */
function host(answer: () => object = () => ({ kind: 'welcome', version: 1 })) {
  const ends: Transport[] = []
  let closes = 0
  const open = vi.fn(async (_url: string) => {
    const [page, end] = memoryPair()
    end.onMessage((message) => {
      if ((message as { kind?: string }).kind === 'hello') end.send(answer())
    })
    end.onClose(() => {
      closes++
    })
    ends.push(end)
    return page
  })
  return { open, drop: () => ends.at(-1)?.close(), closes: () => closes }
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
    expect(logged.mock.calls[0]?.[0]).toBe('No Capability API host for the shell:')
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
    let attempts = 0
    const mirror = host()
    const stop = connectShell({
      address: 'ws://x/ui',
      render: () => {},
      open: (url) => {
        attempts++
        return away ? Promise.reject(new Error('could not connect')) : mirror.open(url)
      },
    })
    await settle()
    await vi.advanceTimersByTimeAsync(999)
    // No second attempt before a full second has passed.
    expect(attempts).toBe(1)
    expect(logged).toHaveBeenCalledTimes(1)
    away = false
    await vi.advanceTimersByTimeAsync(1)
    expect(attempts).toBe(2)
    expect(mirror.open).toHaveBeenCalledTimes(1)
    // A second outage: the connection drops and the host stays away.
    away = true
    mirror.drop()
    await settle()
    await vi.advanceTimersByTimeAsync(3000)
    expect(logged).toHaveBeenCalledTimes(2)
    expect(logged.mock.calls.map((call) => call[0])).toEqual([
      'No Capability API host for the shell:',
      'No Capability API host for the shell:',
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
    expect(mirror.closes()).toBe(1)
    expect(drawn.at(-1)).toBeNull()
    expect(mirror.open).toHaveBeenCalledTimes(1)
  })
})

describe('connectAs', () => {
  it('joins the host as the app it is given, and names that app in what it logs', async () => {
    const said: unknown[] = []
    const mirror = host(() => ({ kind: 'denied', reason: 'version' }))
    const open = vi.fn(async (url: string) => {
      const page = await mirror.open(url)
      const send = page.send.bind(page)
      page.send = (message) => {
        said.push(message)
        send(message)
      }
      return page
    })
    const drawn: Array<CapabilityClient | null> = []
    connectAs('calendar', { address: 'ws://x/ui', render: (c) => drawn.push(c), open })
    await settle()
    expect(said).toEqual([{ kind: 'hello', protocol: 'capability', version: 1, app: 'calendar' }])
    expect(drawn).toEqual([null])
    expect(logged.mock.calls[0]?.[0]).toBe('The Capability API host refused calendar:')
  })

  it("draws with the app's own client once the host welcomes it", async () => {
    const mirror = host()
    const drawn: Array<CapabilityClient | null> = []
    const stop = connectAs('calendar', {
      address: 'ws://x/ui',
      render: (c) => drawn.push(c),
      open: mirror.open,
    })
    await settle()
    expect(drawn.map((client) => client?.app)).toEqual(['calendar'])
    stop()
    expect(drawn.at(-1)).toBeNull()
  })
})
