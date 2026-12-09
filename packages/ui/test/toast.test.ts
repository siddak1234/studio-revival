// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useToast } from '../src/toast.tsx'

/** Camera's toast time. */
const MS = 2500

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('useToast', () => {
  it('shows nothing, then a message for its time', () => {
    const { result } = renderHook(() => useToast(MS))
    expect(result.current[0]).toBeNull()
    act(() => result.current[1]('Saved to Photos'))
    expect(result.current[0]).toBe('Saved to Photos')
    wait(MS - 1)
    expect(result.current[0]).toBe('Saved to Photos')
    wait(1)
    expect(result.current[0]).toBeNull()
  })

  it('replaces a message with a newer one, whose time starts again', () => {
    const { result } = renderHook(() => useToast(MS))
    act(() => result.current[1]('Saved to Photos'))
    wait(2000)
    act(() => result.current[1]('The photo could not be saved'))
    expect(result.current[0]).toBe('The photo could not be saved')
    wait(MS - 1)
    expect(result.current[0]).toBe('The photo could not be saved')
    wait(1)
    expect(result.current[0]).toBeNull()
  })

  it('starts the time again for the same text shown again', () => {
    const { result } = renderHook(() => useToast(MS))
    act(() => result.current[1]('Saved to Photos'))
    wait(2000)
    act(() => result.current[1]('Saved to Photos'))
    wait(2000)
    expect(result.current[0]).toBe('Saved to Photos')
    wait(MS - 2000)
    expect(result.current[0]).toBeNull()
  })

  it('keeps one show function, and leaves no timer behind', () => {
    const { result, rerender, unmount } = renderHook(() => useToast(MS))
    const show = result.current[1]
    act(() => show('Saved to Photos'))
    rerender()
    expect(result.current[1]).toBe(show)
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
