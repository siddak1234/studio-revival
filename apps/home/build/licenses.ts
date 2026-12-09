import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { licensePlugin } from '@studio/config/licenses'

const require = createRequire(import.meta.url)

// uqr exports no path to its licence, so it is found beside the module (dist/index.cjs).
const uqr = join(dirname(require.resolve('uqr')), '..')

/** The licence of each library the home view itself bundles, and where a build ships it. */
export const homeLicenses = [
  // The MIT License asks that its notice travel with the copies (the QR code's encoder, PairingCard).
  { fileName: 'licenses/uqr-MIT.txt', path: join(uqr, 'LICENSE') },
] as const

/** A Vite plugin that ships the licences of the libraries the home view bundles with each build. */
export const homeLicensePlugin = () => licensePlugin('studio-home-licenses', homeLicenses)
