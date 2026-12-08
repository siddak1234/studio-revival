import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { licensePlugin } from '@studio/config/licenses'

const require = createRequire(import.meta.url)

// ical.js exports no path to its licence, so it is found beside the module (dist/ical.es5.cjs).
const icalJs = join(dirname(require.resolve('ical.js')), '..')
const { version } = JSON.parse(readFileSync(join(icalJs, 'package.json'), 'utf8')) as {
  version: string
}

/** The licence of each library packages/data bundles, and where a build ships it. */
export const dataLicenses = [
  {
    fileName: 'licenses/ical.js-MPL-2.0.txt',
    path: join(icalJs, 'LICENSE'),
    // The Mozilla Public License asks that whoever gets the bundle can find the source (3.2).
    preface: `This build includes ical.js ${version}, unmodified, under the Mozilla Public License 2.0, below. Its source: https://github.com/kewisch/ical.js, and on npm as ical.js@${version}.`,
  },
] as const

/** A Vite plugin that ships the licences of the libraries packages/data bundles with each build. */
export const dataLicensePlugin = () => licensePlugin('studio-data-licenses', dataLicenses)
