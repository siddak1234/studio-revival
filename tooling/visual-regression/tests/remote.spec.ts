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

test('the sheet sends the calendar link pasted into it, and its removal', async ({ page }) => {
  const received: unknown[] = []
  await page.routeWebSocket(link.mirror, (mirror) => {
    mirror.onMessage((message) => {
      const said = JSON.parse(String(message)) as { kind?: unknown }
      if (said.kind === 'hello') mirror.send(JSON.stringify({ kind: 'welcome', version: 1 }))
      else received.push(said)
    })
  })
  await page.goto(`/?${new URLSearchParams(link)}`)
  await expect(page.getByText('Connected', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Studio Mirror' }).click()
  const field = page.getByRole('textbox', { name: 'Calendar link' })
  const save = page.getByRole('button', { name: 'Save Link' })
  await expect(save).toBeDisabled()
  await field.fill('calendar.google.com/basic.ics')
  await expect(page.getByText('That is not a calendar link')).toBeVisible()
  await expect(save).toBeDisabled()
  // Pasted with a space around it, as a copied link often is.
  await field.fill(' webcal://p01-caldav.icloud.com/published/2/abc ')
  await save.click()
  await expect(page.getByText('Sent to the mirror.')).toBeVisible()
  await expect(field).toHaveValue('')
  await page.getByRole('button', { name: 'Remove Link' }).click()
  await expect(page.getByText('The mirror no longer has a calendar link.')).toBeVisible()
  expect(received).toEqual([
    {
      kind: 'setting',
      key: 'calendarLink',
      value: 'webcal://p01-caldav.icloud.com/published/2/abc',
    },
    { kind: 'setting', key: 'calendarLink', value: null },
  ])
})
