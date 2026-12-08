import { describe, expect, it } from 'vitest'
import config from './vite.config.ts'

describe("the home view's build", () => {
  it("ships the bundled fonts' licence (studio-font-licenses)", () => {
    const names = (config.plugins ?? [])
      .flat()
      .map((plugin) =>
        plugin && typeof plugin === 'object' && 'name' in plugin ? plugin.name : undefined,
      )
    expect(names).toContain('studio-font-licenses')
  })
})
