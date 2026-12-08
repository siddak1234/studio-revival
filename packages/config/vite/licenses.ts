import { readFileSync } from 'node:fs'

/** A licence a build ships: where in the build, the licence's file, and lines to put before it. */
export interface ShippedLicense {
  fileName: string
  path: string
  preface?: string
}

interface EmitContext {
  emitFile(file: { type: 'asset'; fileName: string; source: string }): string
}

/**
 * A Vite plugin that writes `licenses` into each build: for what a build bundles whose licence
 * asks to travel with it.
 */
export function licensePlugin(name: string, licenses: readonly ShippedLicense[]) {
  return {
    name,
    generateBundle(this: EmitContext) {
      for (const { fileName, path, preface } of licenses) {
        const text = readFileSync(path, 'utf8')
        const source = preface === undefined ? text : `${preface}\n\n${text}`
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
  }
}
