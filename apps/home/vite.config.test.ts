import { describe, expect, it } from 'vitest'
import config from './vite.config.ts'

interface Emitted {
  type: string
  fileName: string
  source: string
}

describe("the home view's build", () => {
  it("ships the bundled fonts' licence (studio-font-licenses)", () => {
    const plugin = (config.plugins ?? [])
      .flat()
      .find(
        (p) => p && typeof p === 'object' && 'name' in p && p.name === 'studio-font-licenses',
      ) as { apply?: unknown; generateBundle?: unknown } | undefined
    // Listed, and not limited to the dev server, so it runs in every build.
    expect(plugin).toBeDefined()
    expect(plugin?.apply).toBeUndefined()
    const emitted: Emitted[] = []
    const generateBundle = plugin?.generateBundle as (this: {
      emitFile(file: Emitted): string
    }) => void
    generateBundle.call({
      emitFile(file) {
        emitted.push(file)
        return ''
      },
    })
    expect(emitted.map((file) => file.fileName)).toEqual(['licenses/Inter-OFL.txt'])
    expect(emitted[0]?.source).toContain('SIL Open Font License')
  })
})
