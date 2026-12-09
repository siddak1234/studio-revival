/** Shape of apps/<name>/app.manifest.json (see ../app-manifest.schema.json). */
export interface AppManifest {
  id: string
  label: string
  shell?: boolean
  capabilities: Array<
    | 'camera'
    | 'mic'
    | 'display'
    | 'storage'
    | 'speaker'
    | 'settings'
    | 'calendar'
    | 'photos'
    | 'pairing'
  >
}
