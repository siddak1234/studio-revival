import { apps } from 'virtual:app-registry'
import { describe, expect, it } from 'vitest'

// No app list here: decision 14 lets a new app touch only its own folder. packages/config's tests
// check the generated module against the manifests on disk; these check the home view's wiring.
describe('the generated app registry, as the home view imports it', () => {
  it('lists the apps under apps/ by id, once each, in order, without the shell', () => {
    const ids = apps.map((app) => app.manifest.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual([...ids].sort((a, b) => a.localeCompare(b)))
    expect(apps.some((app) => app.manifest.shell)).toBe(false)
  })

  it('loads each app as a module that default-exports its root component', async () => {
    for (const app of apps) {
      const module = await app.load()
      expect(typeof module.default, app.manifest.id).toBe('function')
    }
  })
})
