// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { type InputSource, nextTab, useTabs } from '../src/tabs.ts'

afterEach(cleanup)

describe('nextTab', () => {
  it('moves down and up one tab, stopping at the ends', () => {
    expect(nextTab(0, { action: 'down' }, 2)).toBe(1)
    expect(nextTab(1, { action: 'down' }, 2)).toBe(1)
    expect(nextTab(1, { action: 'up' }, 2)).toBe(0)
    expect(nextTab(0, { action: 'up' }, 2)).toBe(0)
  })

  it('stays on any other input', () => {
    for (const action of ['left', 'right', 'select', 'playPause']) {
      expect(nextTab(1, { action }, 3)).toBe(1)
    }
  })
})

/** An app's input as the shell gives it: every listener hears each input until it unsubscribes. */
function inputs() {
  const listeners = new Set<(input: { action: string }) => void>()
  const source: InputSource = (listener) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  const send = (action: string) =>
    act(() => {
      for (const listener of [...listeners]) listener({ action })
    })
  return { source, send, listening: () => listeners.size }
}

describe('useTabs', () => {
  it('opens on the first tab, then follows down and up, stopping at the ends', () => {
    const input = inputs()
    const { result } = renderHook(() => useTabs(['Month', 'Day'], input.source))
    expect(result.current).toBe('Month')
    input.send('down')
    expect(result.current).toBe('Day')
    input.send('down')
    input.send('select')
    expect(result.current).toBe('Day')
    input.send('up')
    input.send('up')
    expect(result.current).toBe('Month')
  })

  it('listens once while open, and not after', () => {
    const input = inputs()
    const { rerender, unmount } = renderHook(() => useTabs(['Month', 'Day'], input.source))
    rerender()
    expect(input.listening()).toBe(1)
    unmount()
    expect(input.listening()).toBe(0)
  })

  it('moves to a new input source, keeping the tab', () => {
    const first = inputs()
    const second = inputs()
    const { result, rerender } = renderHook(({ source }) => useTabs(['Month', 'Day'], source), {
      initialProps: { source: first.source },
    })
    first.send('down')
    rerender({ source: second.source })
    expect([first.listening(), second.listening()]).toEqual([0, 1])
    expect(result.current).toBe('Day')
    second.send('up')
    expect(result.current).toBe('Month')
  })
})
