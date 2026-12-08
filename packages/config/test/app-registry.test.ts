import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { appRegistry, discoverApps } from '../vite/app-registry.ts'

const appsDir = resolve(import.meta.dirname, '../../../apps')
const plugin = appRegistry({ appsDir })
const resolveId = plugin.resolveId as (source: string) => string | undefined
const load = plugin.load as (this: { addWatchFile(path: string): void }, id: string) => string

describe('virtual:app-registry', () => {
  it('resolves only its own module id', () => {
    expect(resolveId('virtual:app-registry')).toBe('\0virtual:app-registry')
    expect(resolveId('react')).toBeUndefined()
  })

  it('lists every app but the shell, loading each entry module, and watches every manifest', () => {
    const watched: string[] = []
    const code = load.call({ addWatchFile: (path) => watched.push(path) }, '\0virtual:app-registry')
    const apps = discoverApps(appsDir)
    for (const app of apps) {
      const row = `{ manifest: ${JSON.stringify(app.manifest)}, load: () => import(${JSON.stringify(app.entryPath)}) }`
      if (app.manifest.shell) expect(code).not.toContain(JSON.stringify(app.manifest))
      else expect(code).toContain(row)
    }
    expect(code.match(/load: \(\) => import\(/g)).toHaveLength(apps.length - 1)
    expect(watched.sort()).toEqual(apps.map((app) => app.manifestPath).sort())
  })
})
