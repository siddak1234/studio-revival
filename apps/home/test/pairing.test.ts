// @vitest-environment jsdom
import type { CapabilityClient, PairingStatus } from '@studio/bridge'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePairing } from '../src/pairing.ts'
import { scriptedHost } from './scripted-host.ts'

const link =
  'http://192.168.1.20:7070/?mirror=ws%3A%2F%2F192.168.1.20%3A7071%2Fremote&token=AAAAAAAAAAAAAAAAAAAAAA'
const noPhone: PairingStatus = { link, phones: 0 }
const onePhone: PairingStatus = { link, phones: 1 }

/** Lets the connection and React catch up: messages delivered, calls answered, the shell drawn. */
const settle = () => act(() => vi.advanceTimersByTimeAsync(0))

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('usePairing', () => {
  it('is null until the host answers, then the status it gives', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => usePairing(host.client))
    await settle()
    expect(host.received.map(({ capability, op }) => `${capability}.${op}`)).toEqual([
      'pairing.status',
    ])
    expect(result.current).toBeNull()
    host.answer(noPhone)
    await settle()
    expect(result.current).toEqual(noPhone)
  })

  it('follows the pairing event after the answer', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => usePairing(host.client))
    await settle()
    host.answer(noPhone)
    await settle()
    host.tell('pairing', onePhone)
    await settle()
    expect(result.current).toEqual(onePhone)
  })

  it('takes the answer over an event sent before it, as the answer is newer', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => usePairing(host.client))
    await settle()
    host.tell('pairing', onePhone)
    await settle()
    expect(result.current).toEqual(onePhone)
    host.answer(noPhone)
    await settle()
    expect(result.current).toEqual(noPhone)
  })

  it('stays null, and logs why, when the host cannot answer', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const host = await scriptedHost()
    const { result } = renderHook(() => usePairing(host.client))
    await settle()
    host.fail('unavailable', 'the mirror has no address yet')
    await settle()
    expect(result.current).toBeNull()
    expect(logged).toHaveBeenCalledWith(
      'The pairing status could not be read:',
      expect.objectContaining({ code: 'unavailable' }),
    )
  })

  it('starts from nothing on a new connection', async () => {
    const first = await scriptedHost()
    const second = await scriptedHost()
    const { result, rerender } = renderHook(
      ({ host }: { host: CapabilityClient }) => usePairing(host),
      { initialProps: { host: first.client } },
    )
    await settle()
    first.answer(onePhone)
    await settle()
    rerender({ host: second.client })
    expect(result.current).toBeNull()
    await settle()
    second.answer(noPhone)
    await settle()
    expect(result.current).toEqual(noPhone)
  })

  it('is null without a connection', () => {
    const { result } = renderHook(() => usePairing(null))
    expect(result.current).toBeNull()
  })

  it('stops listening once gone', async () => {
    const host = await scriptedHost()
    const on = host.client.on.bind(host.client)
    const stopped: string[] = []
    vi.spyOn(host.client, 'on').mockImplementation(((topic, listener) => {
      const off = on(topic, listener)
      return () => {
        stopped.push(topic)
        off()
      }
    }) as CapabilityClient['on'])
    const { unmount } = renderHook(() => usePairing(host.client))
    expect(stopped).toEqual([])
    unmount()
    expect(stopped).toEqual(['pairing'])
  })
})
