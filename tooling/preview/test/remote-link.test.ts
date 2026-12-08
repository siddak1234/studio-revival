import {
  CapabilityClient,
  type ControlClient,
  type Input,
  memoryPair,
  type Transport,
} from '@studio/bridge'
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { createMockHost, type MockHost } from '../mock/host.ts'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { linkRemote, type RemoteStatus } from '../src/remote-link.ts'

/**
 * Opens memory transports to `host`'s /remote, as connectWebSocket opens sockets to the dev
 * server.
 */
function opener(host: MockHost) {
  const ends: Transport[] = []
  const open = vi.fn(async (_url: string) => {
    const [client, server] = memoryPair()
    const session = host.connectRemote({
      send: (message) => server.send(message),
      close: () => server.close(),
    })
    server.onMessage((message) => session.receive(message))
    server.onClose(() => session.close())
    ends.push(server)
    return client
  })
  return { open, ends }
}

/** A UI socket on `host` that records the remote input relayed to it. */
async function ui(host: MockHost) {
  const [client, server] = memoryPair()
  const session = host.connectUi({
    send: (message) => server.send(message),
    close: () => server.close(),
  })
  server.onMessage((message) => session.receive(message))
  const inputs: Input[] = []
  ;(await CapabilityClient.connect(client, 'home')).onControl((input) => inputs.push(input))
  return inputs
}

const settle = () => vi.advanceTimersByTimeAsync(0)
const newHost = () => createMockHost({ manifests: () => [], pairingToken: DEV_PAIRING_TOKEN })

let logged: MockInstance<typeof console.error>
beforeEach(() => {
  vi.useFakeTimers()
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function panel() {
  const statuses: RemoteStatus[] = []
  const client: { current: ControlClient | null } = { current: null }
  return {
    statuses,
    client,
    show: (status: RemoteStatus) => statuses.push(status),
    use: (next: ControlClient | null) => {
      client.current = next
    },
  }
}

describe('the dev remote link', () => {
  it('pairs, shows Connected, and its input reaches the UI', async () => {
    const host = newHost()
    const inputs = await ui(host)
    const { open } = opener(host)
    const p = panel()
    const stop = linkRemote({ url: 'ws://x/remote', pairingToken: DEV_PAIRING_TOKEN, open, ...p })
    await settle()
    expect(p.statuses).toEqual([{ text: 'Connected', connected: true }])
    p.client.current?.send({ action: 'right' })
    await settle()
    expect(inputs).toEqual([{ action: 'right' }])
    expect(logged).not.toHaveBeenCalled()
    stop()
  })

  it('shows Refused with the reason, logs the refusal, and does not try again', async () => {
    const { open } = opener(newHost())
    const p = panel()
    linkRemote({ url: 'ws://x/remote', pairingToken: 'wrong', open, ...p, retryMs: 10 })
    await settle()
    await vi.advanceTimersByTimeAsync(100)
    expect(p.statuses).toEqual([{ text: 'Refused: bad-token', connected: false }])
    expect(p.client.current).toBeNull()
    expect(open).toHaveBeenCalledTimes(1)
    expect(logged).toHaveBeenCalledTimes(1)
    expect(logged.mock.calls[0]?.[0]).toBe('The Control protocol host refused the dev remote:')
  })

  it('shows Not connected when the host is away, logs it once, and connects when it is back', async () => {
    const host = newHost()
    const { open } = opener(host)
    let away = true
    const p = panel()
    const stop = linkRemote({
      url: 'ws://x/remote',
      pairingToken: DEV_PAIRING_TOKEN,
      open: (url) => (away ? Promise.reject(new Error('could not connect')) : open(url)),
      ...p,
      retryMs: 10,
    })
    await settle()
    await vi.advanceTimersByTimeAsync(10)
    await vi.advanceTimersByTimeAsync(10)
    expect(p.statuses.map((status) => status.text)).toEqual([
      'Not connected',
      'Not connected',
      'Not connected',
    ])
    expect(logged).toHaveBeenCalledTimes(1)
    expect(logged.mock.calls[0]?.[0]).toBe('No Control protocol host:')
    away = false
    await vi.advanceTimersByTimeAsync(10)
    expect(p.statuses.at(-1)).toEqual({ text: 'Connected', connected: true })
    stop()
  })

  it('shows Not connected when the connection drops, and pairs again', async () => {
    const host = newHost()
    const { open, ends } = opener(host)
    const p = panel()
    const stop = linkRemote({
      url: 'ws://x/remote',
      pairingToken: DEV_PAIRING_TOKEN,
      open,
      ...p,
      retryMs: 10,
    })
    await settle()
    ends[0]?.close()
    await settle()
    expect(p.statuses.at(-1)).toEqual({ text: 'Not connected', connected: false })
    expect(p.client.current).toBeNull()
    await vi.advanceTimersByTimeAsync(10)
    expect(p.statuses.at(-1)).toEqual({ text: 'Connected', connected: true })
    expect(open).toHaveBeenCalledTimes(2)
    expect(logged).not.toHaveBeenCalled()
    stop()
  })

  it('logs each outage once, and tries again every second by default', async () => {
    const host = newHost()
    const { open, ends } = opener(host)
    let away = true
    let attempts = 0
    const p = panel()
    const stop = linkRemote({
      url: 'ws://x/remote',
      pairingToken: DEV_PAIRING_TOKEN,
      open: (url) => {
        attempts++
        return away ? Promise.reject(new Error('could not connect')) : open(url)
      },
      ...p,
    })
    await settle()
    await vi.advanceTimersByTimeAsync(999)
    // No second attempt before a full second has passed.
    expect(attempts).toBe(1)
    expect(logged).toHaveBeenCalledTimes(1)
    away = false
    await vi.advanceTimersByTimeAsync(1)
    expect(attempts).toBe(2)
    expect(p.statuses.at(-1)).toEqual({ text: 'Connected', connected: true })
    away = true
    ends.at(-1)?.close()
    await settle()
    await vi.advanceTimersByTimeAsync(3000)
    expect(logged).toHaveBeenCalledTimes(2)
    expect(logged.mock.calls.map((call) => call[0])).toEqual([
      'No Control protocol host:',
      'No Control protocol host:',
    ])
    stop()
  })

  it('stop closes the connection, drops the client, shows Not connected and tries nothing more', async () => {
    const host = newHost()
    const { open, ends } = opener(host)
    const p = panel()
    const stop = linkRemote({
      url: 'ws://x/remote',
      pairingToken: DEV_PAIRING_TOKEN,
      open,
      ...p,
      retryMs: 10,
    })
    await settle()
    let hostSawClose = false
    ends[0]?.onClose(() => {
      hostSawClose = true
    })
    stop()
    await settle()
    await vi.advanceTimersByTimeAsync(100)
    expect(hostSawClose).toBe(true)
    expect(p.client.current).toBeNull()
    expect(p.statuses.at(-1)).toEqual({ text: 'Not connected', connected: false })
    expect(open).toHaveBeenCalledTimes(1)
  })
})
