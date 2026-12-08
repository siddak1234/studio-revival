import { describe, expect, it } from 'vitest'
import { dataLicensePlugin } from './licenses.ts'

describe('dataLicensePlugin', () => {
  it("ships ical.js's Mozilla Public License with the build, and says where its source is", () => {
    const emitted: Array<{ fileName: string; source: string }> = []
    dataLicensePlugin().generateBundle.call({
      emitFile: (file) => {
        emitted.push(file)
        return file.fileName
      },
    })
    expect(emitted.map((file) => file.fileName)).toEqual(['licenses/ical.js-MPL-2.0.txt'])
    expect(emitted[0]?.source).toMatch(
      /^This build includes ical\.js 2\.2\.1, unmodified, under the Mozilla Public License 2\.0/,
    )
    expect(emitted[0]?.source).toContain('https://github.com/kewisch/ical.js')
    expect(emitted[0]?.source).toContain('Mozilla Public License Version 2.0')
  })
})
