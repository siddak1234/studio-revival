import { describe, expect, it } from 'vitest'
import { boardIcons, railItems } from '../src/glyphs.tsx'
import { appIcon, homeGrid, screen } from '../src/tokens.ts'

describe('design tokens follow the home view board', () => {
  it('render at the panel size, 1080x1920 portrait', () => {
    expect([screen.width, screen.height]).toEqual([1080, 1920])
    expect(screen.background).toBe('#000')
  })

  it('lay 13 icons out in rows of 4, 5 and 4', () => {
    expect(homeGrid.rows.map((row) => row.xs.length)).toEqual([4, 5, 4])
    expect(boardIcons).toHaveLength(13)
  })

  it('space columns by the slot width, as on the board', () => {
    for (const row of homeGrid.rows) {
      for (let i = 1; i < row.xs.length; i++) {
        expect((row.xs[i] ?? 0) - (row.xs[i - 1] ?? 0)).toBeCloseTo(appIcon.slotWidth, 1)
      }
    }
  })

  it('keep the board order of icons and rail items', () => {
    expect(boardIcons.map((icon) => icon.label)).toEqual([
      'Gallery',
      'Music',
      'Weather',
      'Widgets',
      'Clock',
      'Fitness',
      'Closet',
      'Mindful',
      'Podcasts',
      'Notes',
      'Calendar',
      'Home',
      'Tools',
    ])
    expect(railItems.map((item) => item.label)).toEqual(['Apps', 'Store', 'Settings'])
  })
})
