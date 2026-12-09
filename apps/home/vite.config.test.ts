import { describe, expect, it } from 'vitest'
import config from './vite.config.ts'

interface Emitted {
  type: string
  fileName: string
  source: string
}

describe("the home view's build", () => {
  it.each([
    ['studio-font-licenses', 'licenses/Inter-OFL.txt', 'SIL Open Font License'],
    ['studio-data-licenses', 'licenses/ical.js-MPL-2.0.txt', 'Mozilla Public License'],
    ['studio-home-licenses', 'licenses/uqr-MIT.txt', 'MIT License'],
  ])('ships the licences %s writes', (name, fileName, licence) => {
    const plugin = (config.plugins ?? [])
      .flat()
      .find((p) => p && typeof p === 'object' && 'name' in p && p.name === name) as
      | { apply?: unknown; generateBundle?: unknown }
      | undefined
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
    expect(emitted.map((file) => file.fileName)).toEqual([fileName])
    expect(emitted[0]?.source).toContain(licence)
  })
})
