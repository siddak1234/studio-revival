import { describe, expect, it } from 'vitest'
import { AppPlaceholder } from '../src/components.tsx'
import { boardIcons, railItems } from '../src/glyphs.tsx'
import { appIcon, homeGrid, screen, textStyles } from '../src/tokens.ts'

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
      'Camera',
    ])
    expect(railItems.map((item) => item.label)).toEqual(['Apps', 'Store', 'Settings'])
  })
})

describe("the Closet board's title and label styles", () => {
  it("are the board's CSS: the title 48 px on 68 px at weight 700, the labels 28 px at weight 500 in 75% white", () => {
    expect(textStyles).toEqual({
      title: { fontSize: 48, lineHeight: '68px', fontWeight: 700 },
      label: { fontSize: 28, fontWeight: 500, color: 'rgba(255,255,255,.75)' },
    })
  })

  it("draw the placeholder screens' title and line of text", () => {
    const [title, line] = AppPlaceholder({ title: 'Clock', phase: 'Phase 3' }).props.children
    expect(title.props.style).toEqual({ margin: 0, ...textStyles.title })
    expect(line.props.style).toEqual({ margin: 0, ...textStyles.label })
  })
})
