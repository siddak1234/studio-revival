import { ControlDeniedError, type Input, memoryPair, type Transport } from '@studio/bridge'
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { type Render, type SetSetting, start } from '../src/start.ts'
import { mirror, watched } from './mirror.ts'

/** The remote's address carries the mirror's /remote URL and the pairing token (src/link.ts). */
const search = '?mirror=ws%3A%2F%2Fmirror.test%2Fremote&token=abc'
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

/** Records what start draws: "Connected" or not, where input goes, and where settings go. */
function screen() {
  const draws: { connected: boolean; send: (input: Input) => void; setSetting: SetSetting }[] = []
  const render: Render = (connected, send, setSetting) => {
    draws.push({ connected, send, setSetting })
  }
  return { draws, render, shown: () => draws.map((draw) => draw.connected) }
}

/** Opens `transport` for any address, recording the addresses asked for. */
function opener(transport: Transport) {
  return vi.fn(async (_url: string) => transport)
}

let logged: MockInstance<typeof console.error>
beforeEach(() => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('starting the remote', () => {
  it('draws "Connected" once the mirror welcomes it, and then sends each input to the mirror', async () => {
    const [remote, host] = memoryPair()
    const received = mirror(host)
    const open = opener(remote)
    const { draws, render, shown } = screen()
    const started = start(search, render, open)
    // "Not connected" at once, before the socket opens.
    expect(shown()).toEqual([false])
    await started
    expect(shown()).toEqual([false, true])
    // Input from the "Not connected" draw goes nowhere; from the "Connected" one, to the mirror.
    draws[0]?.send({ action: 'back' })
    draws[1]?.send({ action: 'home' })
    draws[1]?.send({ action: 'openApp', app: 'closet' })
    await tick()
    expect(open.mock.calls).toEqual([['ws://mirror.test/remote']])
    // Each input reaches the mirror as a ControlInputMessage, after the hello with the token.
    expect(received).toEqual([
      { kind: 'hello', protocol: 'control', version: 1, pairingToken: 'abc' },
      { kind: 'input', input: { action: 'home' } },
      { kind: 'input', input: { action: 'openApp', app: 'closet' } },
    ])
    expect(logged).not.toHaveBeenCalled()
  })

  it('sends each setting to the mirror once connected, and none from the "Not connected" draw', async () => {
    const [remote, host] = memoryPair()
    const received = mirror(host)
    const { draws, render } = screen()
    await start(search, render, opener(remote))
    draws[0]?.setSetting('calendarLink', 'https://example.com/a.ics')
    draws[1]?.setSetting('calendarLink', 'webcal://example.com/b')
    draws[1]?.setSetting('calendarLink', null)
    await tick()
    expect(received.slice(1)).toEqual([
      { kind: 'setting', key: 'calendarLink', value: 'webcal://example.com/b' },
      { kind: 'setting', key: 'calendarLink', value: null },
    ])
  })

  it('stays "Not connected" with no usable link, opens nothing and logs why', async () => {
    const open = vi.fn<(url: string) => Promise<Transport>>()
    const { render, shown } = screen()
    await start('', render, open)
    await start('?mirror=http%3A%2F%2Fmirror.test%2Fremote&token=abc', render, open)
    expect(shown()).toEqual([false, false])
    expect(open).not.toHaveBeenCalled()
    expect(logged).toHaveBeenCalledTimes(2)
    expect(logged).toHaveBeenLastCalledWith(
      "Not connected: the remote's address needs ?mirror=<the mirror's /remote WebSocket URL>&token=<pairing token>",
    )
  })

  it('stays "Not connected" when the socket will not open, logs why and does not try again', async () => {
    const error = new Error('could not connect')
    const open = vi.fn((_url: string): Promise<Transport> => Promise.reject(error))
    const { render, shown } = screen()
    await start(search, render, open)
    expect(shown()).toEqual([false])
    expect(open).toHaveBeenCalledTimes(1)
    expect(logged).toHaveBeenCalledWith('Not connected to the mirror:', error)
  })

  it('draws "Not connected" again when the connection drops, and input then goes nowhere', async () => {
    const [remote, host] = memoryPair()
    const received = mirror(host)
    const { draws, render, shown } = screen()
    await start(search, render, opener(remote))
    host.close()
    await tick()
    expect(shown()).toEqual([false, true, false])
    // The "Connected" draw's input, pressed before the redraw lands, goes nowhere and throws nothing.
    expect(() => draws[1]?.send({ action: 'home' })).not.toThrow()
    draws[2]?.send({ action: 'back' })
    await tick()
    expect(received).toEqual([
      { kind: 'hello', protocol: 'control', version: 1, pairingToken: 'abc' },
    ])
    expect(logged).toHaveBeenCalledWith('Not connected to the mirror:', 'the connection ended')
  })

  it('stays "Not connected" when the mirror refuses the token, and closes the socket', async () => {
    const [remote, host] = memoryPair()
    mirror(host, { kind: 'denied', reason: 'bad-token' })
    const { transport, state } = watched(remote)
    const open = opener(transport)
    const { render, shown } = screen()
    await start(search, render, open)
    expect(shown()).toEqual([false])
    expect(state.closed).toBe(true)
    expect(open).toHaveBeenCalledTimes(1)
    expect(logged).toHaveBeenCalledWith(
      'Not connected to the mirror:',
      expect.any(ControlDeniedError),
    )
  })

  it('stays "Not connected" when the mirror does not answer, and closes the socket', async () => {
    vi.useFakeTimers()
    const [remote, host] = memoryPair()
    const received = mirror(host, null)
    const { transport, state } = watched(remote)
    const open = opener(transport)
    const { render, shown } = screen()
    const started = start(search, render, open)
    await vi.runAllTimersAsync()
    await started
    expect(received).toHaveLength(1)
    expect(shown()).toEqual([false])
    expect(state.closed).toBe(true)
    expect(open).toHaveBeenCalledTimes(1)
    expect(logged).toHaveBeenCalledWith('Not connected to the mirror:', expect.any(Error))
  })
})
