/**
 * Generated at build time from each apps/<name>/app.manifest.json by @studio/config/app-registry.
 */
declare module 'virtual:app-registry' {
  import type { AppProps } from '@studio/bridge'
  import type { AppManifest } from '@studio/config/app-manifest'
  import type { ComponentType } from 'react'

  export const apps: ReadonlyArray<{
    manifest: AppManifest
    /** The app's src/index.tsx, whose default export is its root component. */
    load: () => Promise<{ default: ComponentType<AppProps> }>
  }>
}
