import { existsSync, readFileSync } from 'node:fs'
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

  it('every app folder has a valid manifest', () => {
    expect(apps.length).toBeGreaterThan(0)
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

  it('exactly one shell, and every entry module exists', () => {
    expect(apps.filter((a) => a.manifest.shell)).toHaveLength(1)
    for (const app of apps) expect(existsSync(app.entryPath), app.entryPath).toBe(true)
  })
})
