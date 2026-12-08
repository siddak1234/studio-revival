import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

/** The licence of each font packages/ui bundles, and where a build ships it. */
export const fontLicenses = [
  { fileName: 'licenses/Inter-OFL.txt', path: require.resolve('@fontsource/inter/LICENSE') },
] as const

interface EmitContext {
  emitFile(file: { type: 'asset'; fileName: string; source: string }): string
}

/**
 * A Vite plugin that ships the bundled fonts' licence with each build. The SIL Open Font License
 * lets Inter be bundled for offline use as long as its licence travels with it (WEB-29, WEB-30).
 */
export function fontLicensePlugin() {
  return {
    name: 'studio-font-licenses',
    generateBundle(this: EmitContext) {
      for (const { fileName, path } of fontLicenses) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(path, 'utf8') })
      }
    },
  }
}
