import { describe, expect, it, vi } from 'vitest'

// Stand-in text styles with values no board uses: whatever reads them must show these.
vi.mock('@studio/ui', async (importOriginal) => {
  const ui = await importOriginal<typeof import('@studio/ui')>()
  return {
    ...ui,
    textStyles: {
      title: { fontSize: 1001, lineHeight: '1002px', fontWeight: 900 },
      label: { fontSize: 1003, fontWeight: 100, color: 'rgb(1, 2, 3)' },
    },
  }
})

const { board } = await import('../src/board.ts')

describe("Closet's title and label styles", () => {
  it("come from @studio/ui's textStyles, not a copy (plan p. 9: a value that appears twice moves into a package)", () => {
    expect(board.title).toMatchObject({ fontSize: 1001, lineHeight: '1002px', fontWeight: 900 })
    expect(board.rowLabel).toEqual({ fontSize: 1003, fontWeight: 100, color: 'rgb(1, 2, 3)' })
    expect(board.cameraText).toMatchObject({ color: 'rgb(1, 2, 3)' })
    expect(board.price).toMatchObject({ color: 'rgb(1, 2, 3)' })
  })
})
