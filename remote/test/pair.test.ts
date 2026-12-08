import { ControlDeniedError, memoryPair } from '@studio/bridge'
import { describe, expect, it } from 'vitest'
import type { Link } from '../src/link.ts'
import { pair } from '../src/pair.ts'
import { mirror, watched } from './mirror.ts'

const link: Link = { mirror: 'ws://mirror.test/remote', token: 'abc' }
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('pairing with the mirror', () => {
  it('opens the link address, says hello with its token and then sends input', async () => {
    const [remote, host] = memoryPair()
    const received = mirror(host)
    const opened: string[] = []
    const client = await pair(link, async (url) => {
      opened.push(url)
      return remote
    })
    client.send({ action: 'select' })
    await tick()
    expect(opened).toEqual(['ws://mirror.test/remote'])
    expect(received).toEqual([
      { kind: 'hello', protocol: 'control', version: 1, pairingToken: 'abc' },
      { kind: 'input', input: { action: 'select' } },
    ])
  })

  it('closes the socket and rejects when the mirror refuses the token', async () => {
    const [remote, host] = memoryPair()
    mirror(host, { kind: 'denied', reason: 'bad-token' })
    const { transport, state } = watched(remote)
    await expect(pair(link, async () => transport)).rejects.toBeInstanceOf(ControlDeniedError)
    expect(state.closed).toBe(true)
  })

  it('rejects when the socket will not open', async () => {
    const error = new Error('could not connect')
    await expect(pair(link, () => Promise.reject(error))).rejects.toBe(error)
  })
})
