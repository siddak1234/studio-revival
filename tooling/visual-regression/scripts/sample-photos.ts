// Makes the sample photos @studio/media/testing serves (packages/media/test/fixtures/photos):
// eighteen colour studies standing in for photos, as the Photos board drew them (none of them
// anyone's photo), encoded as JPEGs by Firefox's canvas, as the mirror's own engine encodes them,
// in this package's Firefox 143 beta. Run:
//   pnpm --filter @studio/visual-regression exec node scripts/sample-photos.ts
import { writeFileSync } from 'node:fs'
import { firefox } from '@playwright/test'

/** The board's colour studies (apps/photos before it showed live photos): a light and a dark. */
export const STUDIES = [
  ['#7fb6e8', '#2f5d8c'],
  ['#f2c57c', '#c9733f'],
  ['#9cc59a', '#3f6b4a'],
  ['#e8a0a8', '#8a3d5c'],
  ['#b8c4d9', '#4f5d7a'],
  ['#f5dcae', '#b7884f'],
  ['#6fa8a2', '#24504f'],
  ['#d9b3e6', '#6a4b8c'],
  ['#f0b38a', '#a34e3a'],
  ['#a9d4f0', '#3e7fae'],
  ['#c8d8a4', '#66804a'],
  ['#f2d3c4', '#b06b56'],
  ['#8fb4c9', '#30566e'],
  ['#e6c98f', '#8e6b2f'],
  ['#b5a8d9', '#4e4385'],
  ['#9fd1bd', '#2f6e5a'],
  ['#f4b9c3', '#a14866'],
  ['#c4ccd6', '#59616e'],
] as const

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const browser = await firefox.launch({ channel: 'firefox-beta' })
  const page = await browser.newPage()
  const out = new URL('../../../packages/media/test/fixtures/photos/', import.meta.url)
  const encoded = await page.evaluate(async (studies) => {
    /** A study lit from the top left, as the board's CSS radial-gradient(120% 90% at 25% 20%, ...). */
    const draw = (colors: readonly string[], width: number, height: number, quality: number) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d') as CanvasRenderingContext2D
      context.setTransform(1.2 * width, 0, 0, 0.9 * height, 0.25 * width, 0.2 * height)
      const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1)
      gradient.addColorStop(0, colors[0] as string)
      gradient.addColorStop(1, colors[1] as string)
      context.fillStyle = gradient
      context.fillRect(-1, -1, 2, 2)
      return new Promise<string>((done) =>
        canvas.toBlob(
          async (blob) => {
            const bytes = new Uint8Array(await (blob as Blob).arrayBuffer())
            done(btoa(String.fromCharCode(...bytes)))
          },
          'image/jpeg',
          quality,
        ),
      )
    }
    const thumbnails = await Promise.all(studies.map((colors) => draw(colors, 320, 320, 0.8)))
    const full = await draw(studies[0] as readonly string[], 1080, 1440, 0.9)
    return { thumbnails, full }
  }, STUDIES)
  encoded.thumbnails.forEach((data, i) => {
    writeFileSync(
      new URL(`study-${String(i + 1).padStart(2, '0')}.jpg`, out),
      Buffer.from(data, 'base64'),
    )
  })
  writeFileSync(new URL('study-01-full.jpg', out), Buffer.from(encoded.full, 'base64'))
  await browser.close()
  console.log('wrote 18 thumbnails and the first study in full')
}
