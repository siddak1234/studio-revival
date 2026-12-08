import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { describe, expect, it } from 'vitest'
import { discoverApps } from '../vite/app-registry.ts'

const appsDir = resolve(import.meta.dirname, '../../../apps')
const schema = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../app-manifest.schema.json'), 'utf8'),
) as object
const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema)

describe('app manifests', () => {
  const apps = discoverApps(appsDir)

  it('every folder under apps/ has a manifest, so none drops out of the registry', () => {
    const folders = readdirSync(appsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
    expect(folders.length).toBeGreaterThan(0)
    for (const folder of folders) {
      expect(existsSync(join(appsDir, folder, 'app.manifest.json')), folder).toBe(true)
    }
    expect(apps).toHaveLength(folders.length)
  })

  it('every manifest is valid', () => {
    for (const app of apps) {
      const ok = validate(app.manifest)
      expect(ok, `${app.manifestPath}: ${JSON.stringify(validate.errors)}`).toBe(true)
    }
  })

  it('ids are unique and match their folder', () => {
    const ids = apps.map((a) => a.manifest.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const app of apps) {
      expect(app.manifestPath).toBe(join(appsDir, app.manifest.id, 'app.manifest.json'))
    }
  })

  it('exactly one shell, and every other app has its entry module', () => {
    expect(apps.filter((a) => a.manifest.shell)).toHaveLength(1)
    for (const app of apps) {
      if (!app.manifest.shell) expect(existsSync(app.entryPath), app.entryPath).toBe(true)
    }
  })
})
