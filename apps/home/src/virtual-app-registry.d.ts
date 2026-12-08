/**
 * Generated at build time from each apps/<name>/app.manifest.json by @studio/config/app-registry.
 */
declare module 'virtual:app-registry' {
  import type { AppManifest } from '@studio/config/app-manifest'
  import type { ComponentType } from 'react'

  export const apps: ReadonlyArray<{
    manifest: AppManifest
    load: () => Promise<{ default: ComponentType }>
  }>
}
