// @vitest-environment jsdom
import type { CapabilityClient } from '@studio/bridge'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stepVolume, useVolume, VOLUME_SHOWN_MS, VOLUME_STEPS } from '../src/volume.ts'
import { type Received, scriptedHost } from './scripted-host.ts'

describe('stepVolume', () => {
  it('moves one of iOS’s sixteen steps', () => {
    expect(VOLUME_STEPS).toBe(16)
    expect(stepVolume(0.5, 'volumeUp')).toBe(9 / 16)
    expect(stepVolume(0.5, 'volumeDown')).toBe(7 / 16)
  })

  it('starts from the nearest step for a level between steps', () => {
    // 0.2 is 3.2 steps: the nearest is 3, so up is 4 and down is 2.
    expect(stepVolume(0.2, 'volumeUp')).toBe(4 / 16)
    expect(stepVolume(0.2, 'volumeDown')).toBe(2 / 16)
  })

  it('stays within silent and full', () => {
    expect(stepVolume(1, 'volumeUp')).toBe(1)
    expect(stepVolume(0, 'volumeDown')).toBe(0)
    expect(stepVolume(1 / 32, 'volumeDown')).toBe(0)
  })
})

/** The speaker calls the shell made, each with the level it set: `setVolume 0.5625`. */
const calls = (received: Received[]) =>
  received.map(({ op, args }) => (args === undefined ? op : `${op} ${args.level}`))

/** Lets the connection and React catch up: messages delivered, calls answered, the shell drawn. */
const settle = () => act(() => vi.advanceTimersByTimeAsync(0))

describe('useVolume', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('reads the level at the first press, then sets it a step on and shows it', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => useVolume(host.client))
    act(() => result.current.press('volumeUp'))
    await settle()
    expect(calls(host.received)).toEqual(['getVolume'])
    expect(result.current.shown).toBeNull()
    host.answer({ level: 0.5 })
    await settle()
    expect(result.current.shown).toBe(9 / 16)
    expect(calls(host.received)).toEqual(['getVolume', 'setVolume 0.5625'])
  })

  it('takes presses in turn, each from the level the one before it set', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => useVolume(host.client))
    act(() => {
      result.current.press('volumeUp')
      result.current.press('volumeUp')
      result.current.press('volumeDown')
    })
    await settle()
    host.answer({ level: 0.5 })
    await settle()
    // The second press waits for the first one's answer.
    expect(calls(host.received)).toEqual(['getVolume', 'setVolume 0.5625'])
    for (const level of [9 / 16, 10 / 16, 9 / 16]) {
      host.answer({ level })
      await settle()
    }
    expect(calls(host.received)).toEqual([
      'getVolume',
      'setVolume 0.5625',
      'setVolume 0.625',
      'setVolume 0.5625',
    ])
    expect(result.current.shown).toBe(9 / 16)
  })

  it('takes the level from the speaker event, so a press reads nothing', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => useVolume(host.client))
    host.tell('speaker', { level: 0.25 })
    await settle()
    // An event alone does not put the volume up.
    expect(result.current.shown).toBeNull()
    act(() => result.current.press('volumeDown'))
    await settle()
    expect(calls(host.received)).toEqual(['setVolume 0.1875'])
    expect(result.current.shown).toBe(3 / 16)
  })

  it('shows the level an event gives while the volume is up', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => useVolume(host.client))
    act(() => result.current.press('volumeUp'))
    await settle()
    host.answer({ level: 0.5 })
    await settle()
    host.tell('speaker', { level: 0.75 })
    await settle()
    expect(result.current.shown).toBe(0.75)
  })

  it('hides the level VOLUME_SHOWN_MS after the last press', async () => {
    const host = await scriptedHost()
    const { result } = renderHook(() => useVolume(host.client))
    act(() => result.current.press('volumeUp'))
    await settle()
    host.answer({ level: 0.5 })
    await settle()
    host.answer({ level: 9 / 16 })
    await settle()
    await act(() => vi.advanceTimersByTimeAsync(VOLUME_SHOWN_MS - 500))
    act(() => result.current.press('volumeUp'))
    await settle()
    await act(() => vi.advanceTimersByTimeAsync(VOLUME_SHOWN_MS - 1))
    expect(result.current.shown).toBe(10 / 16)
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(result.current.shown).toBeNull()
  })

  it('logs a press the host fails, and takes the next', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const host = await scriptedHost()
    const { result } = renderHook(() => useVolume(host.client))
    act(() => result.current.press('volumeUp'))
    await settle()
    host.fail('unavailable', 'the speaker is busy')
    await settle()
    expect(logged).toHaveBeenCalledWith(
      'The volume could not be set:',
      expect.objectContaining({ code: 'unavailable' }),
    )
    expect(result.current.shown).toBeNull()
    act(() => result.current.press('volumeUp'))
    await settle()
    host.answer({ level: 0.5 })
    await settle()
    expect(calls(host.received)).toEqual(['getVolume', 'getVolume', 'setVolume 0.5625'])
    expect(result.current.shown).toBe(9 / 16)
  })

  it('does nothing without a connection', async () => {
    const { result } = renderHook(() => useVolume(null))
    act(() => result.current.press('volumeUp'))
    await settle()
    expect(result.current.shown).toBeNull()
  })

  it('forgets the level, and the old connection’s events, on a new connection', async () => {
    const first = await scriptedHost()
    const second = await scriptedHost()
    const { result, rerender } = renderHook(
      ({ host }: { host: CapabilityClient }) => useVolume(host),
      { initialProps: { host: first.client } },
    )
    first.tell('speaker', { level: 0.25 })
    await settle()
    rerender({ host: second.client })
    first.tell('speaker', { level: 0.75 })
    await settle()
    act(() => result.current.press('volumeUp'))
    await settle()
    expect(calls(first.received)).toEqual([])
    expect(calls(second.received)).toEqual(['getVolume'])
  })
})
