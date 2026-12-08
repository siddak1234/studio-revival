import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { AppManifest } from './app-manifest.ts'

export type { AppManifest }

export interface DiscoveredApp {
  manifest: AppManifest
  manifestPath: string
  /**
   * Absolute path of the app's src/index.tsx, which default-exports its root component. Unused
   * for the shell, which boots from its own index.html.
   */
  entryPath: string
}

const VIRTUAL_ID = 'virtual:app-registry'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

/** Reads every apps/<name>/app.manifest.json. The shell (home view) is returned too, flagged. */
export function discoverApps(appsDir: string): DiscoveredApp[] {
  const root = resolve(appsDir)
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(root, d.name, 'app.manifest.json')))
    .map((d) => {
      const manifestPath = join(root, d.name, 'app.manifest.json')
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as AppManifest
      return {
        manifest,
        manifestPath,
        entryPath: join(root, d.name, 'src/index.tsx'),
      }
    })
    .sort((a, b) => a.manifest.id.localeCompare(b.manifest.id))
}

/**
 * Generates `virtual:app-registry` from the app manifests, so the home view mounts apps without
 * importing them by hand and a new app touches no other app (decision 14); pnpm records the new
 * folder in the root lockfile. Every app is still part of the one web bundle; each loads as its
 * own chunk.
 */
export function appRegistry(options: { appsDir: string }): Plugin {
  return {
    name: 'studio-app-registry',
    resolveId(source) {
      return source === VIRTUAL_ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined
      const apps = discoverApps(options.appsDir)
      for (const app of apps) this.addWatchFile(app.manifestPath)
      const rows = apps
        .filter((app) => !app.manifest.shell)
        .map(
          (app) =>
            `  { manifest: ${JSON.stringify(app.manifest)}, load: () => import(${JSON.stringify(app.entryPath)}) },`,
        )
      return `export const apps = [\n${rows.join('\n')}\n]\n`
    },
  }
}
