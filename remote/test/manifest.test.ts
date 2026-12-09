import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const publicFile = (name: string) => new URL(`../public/${name}`, import.meta.url)

/** A PNG's width and height, from its IHDR chunk. */
function pngSize(name: string): [number, number] {
  const bytes = readFileSync(publicFile(name))
  expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
}

const manifest = JSON.parse(readFileSync(publicFile('manifest.webmanifest'), 'utf8')) as {
  name: string
  display: string
  start_url?: string
  icons: Array<{ src: string; sizes: string; type: string }>
}
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

describe("the remote's web app manifest", () => {
  it('opens the remote on its own, from the link it was added from', () => {
    expect(manifest.name).toBe('Studio Mirror')
    expect(manifest.display).toBe('standalone')
    // A start_url would drop the mirror's address and pairing token from the link.
    expect(manifest.start_url).toBeUndefined()
    expect(page).toContain('<link rel="manifest" href="/manifest.webmanifest" />')
  })

  it.each(manifest.icons)('names an icon that exists at its size: $src', ({ src, sizes, type }) => {
    expect(type).toBe('image/png')
    const [width, height] = pngSize(src.replace(/^\//, ''))
    expect(`${width}x${height}`).toBe(sizes)
  })

  it("gives iOS its home-screen icon at iOS's size", () => {
    expect(page).toContain('<link rel="apple-touch-icon" href="/icon-180.png" />')
    expect(pngSize('icon-180.png')).toEqual([180, 180])
  })
})
