// Makes the phone remote's home-screen icons (remote/public): remote/public/icon.svg, drawn for this
// project, rendered at each size a phone asks for by this package's Firefox 143 beta. Run:
//   pnpm --filter @studio/visual-regression exec node scripts/remote-icons.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { firefox } from '@playwright/test'

/** Each icon's side in pixels: iOS's home screen (180), and the web app manifest's two (192, 512). */
export const ICON_SIDES = [180, 192, 512] as const

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const folder = new URL('../../../remote/public/', import.meta.url)
  const svg = readFileSync(new URL('icon.svg', folder), 'utf8')
  const browser = await firefox.launch({ channel: 'firefox-beta' })
  for (const side of ICON_SIDES) {
    const page = await browser.newPage({ viewport: { width: side, height: side } })
    await page.setContent(
      `<!doctype html><body style="margin:0"><img style="display:block;width:${side}px;height:${side}px" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></body>`,
    )
    await page.locator('img').evaluate((image: HTMLImageElement) => image.decode())
    writeFileSync(new URL(`icon-${side}.png`, folder), await page.screenshot())
    await page.close()
  }
  await browser.close()
}
