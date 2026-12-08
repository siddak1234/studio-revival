import { createRequire } from 'node:module'
import { licensePlugin } from '@studio/config/licenses'

const require = createRequire(import.meta.url)

/** The licence of each font packages/ui bundles, and where a build ships it. */
export const fontLicenses = [
  { fileName: 'licenses/Inter-OFL.txt', path: require.resolve('@fontsource/inter/LICENSE') },
] as const

/**
 * A Vite plugin that ships the bundled fonts' licence with each build. The SIL Open Font License
 * lets Inter be bundled for offline use as long as its licence travels with it (WEB-29, WEB-30).
 */
export const fontLicensePlugin = () => licensePlugin('studio-font-licenses', fontLicenses)
