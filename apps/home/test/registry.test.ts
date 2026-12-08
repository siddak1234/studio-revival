import { apps } from 'virtual:app-registry'
import { describe, expect, it } from 'vitest'

describe('the generated app registry, as the home view imports it', () => {
  it('lists every app under apps/ except the shell, by id', () => {
    expect(apps.map((app) => app.manifest.id)).toEqual([
      'calendar',
      'clock',
      'closet',
      'photos',
      'weather',
    ])
  })

  it('loads each app as a module that default-exports its root component', async () => {
    for (const app of apps) {
      const module = await app.load()
      expect(typeof module.default, app.manifest.id).toBe('function')
    }
  })
})
