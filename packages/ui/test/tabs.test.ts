import { describe, expect, it } from 'vitest'
import { nextTab } from '../src/tabs.ts'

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
