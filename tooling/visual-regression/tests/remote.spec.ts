import { expect, test } from '@playwright/test'

/**
 * The mirror's address and the pairing token, read by the remote from its own link
 * (remote/README.md, Choices). The `.invalid` name never resolves: Playwright answers the socket
 * inside the page, so no mirror runs and no port is bound for it.
 */
const link = { mirror: 'ws://mirror.invalid/remote', token: 'visual' }

test('the remote at rest, connected, matches its baseline', async ({ page }) => {
  // The board draws "Connected": a stand-in for glass-host's /remote answers the remote's hello
  // with welcome (glass.schema.json), as the mirror does when it accepts the pairing token.
  await page.routeWebSocket(link.mirror, (mirror) => {
    mirror.onMessage((message) => {
      const { kind } = JSON.parse(String(message)) as { kind?: unknown }
      if (kind === 'hello') mirror.send(JSON.stringify({ kind: 'welcome', version: 1 }))
    })
  })
  await page.goto(`/?${new URLSearchParams(link)}`)
  await expect(page.getByText('Connected', { exact: true })).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  // The remote fills the phone's viewport (remote/README.md, Choices): here the board's 390x844.
  const box = await page.locator('#root > div').boundingBox()
  expect(box).toEqual({ x: 0, y: 0, width: 390, height: 844 })
  await expect(page).toHaveScreenshot('remote.png')
})

test('the remote with its "Studio Mirror" sheet open matches its baseline', async ({ page }) => {
  await page.routeWebSocket(link.mirror, (mirror) => {
    mirror.onMessage((message) => {
      const { kind } = JSON.parse(String(message)) as { kind?: unknown }
      if (kind === 'hello') mirror.send(JSON.stringify({ kind: 'welcome', version: 1 }))
    })
  })
  await page.goto(`/?${new URLSearchParams(link)}`)
  await expect(page.getByText('Connected', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Studio Mirror' }).click()
  await expect(page.getByRole('region', { name: 'Studio Mirror' })).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  await expect(page).toHaveScreenshot('remote-sheet.png')
})
