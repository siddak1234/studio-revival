import { describe, expect, it, vi } from 'vitest'

// Stand-in text styles with values no board uses: AppPlaceholder must show these.
vi.mock('../src/tokens.ts', async (importOriginal) => {
  const tokens = await importOriginal<typeof import('../src/tokens.ts')>()
  return {
    ...tokens,
    textStyles: {
      title: { fontSize: 1001, lineHeight: '1002px', fontWeight: 900 },
      label: { fontSize: 1003, fontWeight: 100, color: 'rgb(1, 2, 3)' },
    },
  }
})

const { AppPlaceholder } = await import('../src/components.tsx')

describe("AppPlaceholder's title and line of text", () => {
  it('take their styles from textStyles, not a copy', () => {
    const [title, line] = AppPlaceholder({ title: 'Clock', phase: 'Phase 3' }).props.children
    expect(title.props.style).toEqual({
      margin: 0,
      fontSize: 1001,
      lineHeight: '1002px',
      fontWeight: 900,
    })
    expect(line.props.style).toEqual({
      margin: 0,
      fontSize: 1003,
      fontWeight: 100,
      color: 'rgb(1, 2, 3)',
    })
  })
})
