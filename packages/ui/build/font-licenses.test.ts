import { describe, expect, it } from 'vitest'
import { fontLicensePlugin } from './font-licenses.ts'

describe('fontLicensePlugin', () => {
  it("ships Inter's SIL Open Font License with the build", () => {
    const emitted: Array<{ fileName: string; source: string }> = []
    fontLicensePlugin().generateBundle.call({
      emitFile: (file) => {
        emitted.push(file)
        return file.fileName
      },
    })
    expect(emitted.map((file) => file.fileName)).toEqual(['licenses/Inter-OFL.txt'])
    expect(emitted[0]?.source).toContain('SIL OPEN FONT LICENSE Version 1.1')
    expect(emitted[0]?.source).toContain('The Inter Project Authors')
  })
})
