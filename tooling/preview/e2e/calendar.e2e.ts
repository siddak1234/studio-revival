import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect } from '@playwright/test'
import { ControlClient, connectWebSocket } from '@studio/bridge'
import { SAMPLE_CALENDAR } from '@studio/data/testing'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { hostAddresses } from '../src/host.ts'
import { test } from './harness.ts'

test('Calendar joins the host as itself and shows the calendar at the link the phone remote sets', async ({
  page,
  harness,
  host,
  baseURL,
}) => {
  // The calendar's server, on this Mac's loopback address: the host fetches the feed from it, as
  // glass-host fetches the owner's from Google or iCloud.
  const server = createServer((_, response) => {
    response.setHeader('content-type', 'text/calendar; charset=utf-8')
    response.end(SAMPLE_CALENDAR)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const feed = `http://127.0.0.1:${(server.address() as AddressInfo).port}/basic.ics`
  const remoteAddress = (host ?? hostAddresses('', new URL(baseURL ?? '').host)).remote
  let remote: ControlClient | null = null
  try {
    // The sample calendar's December, in the recorded place, Cupertino.
    await page.clock.setFixedTime(new Date('2026-12-08T17:41:00Z'))
    await page.goto(harness)
    await expect(page.locator('#status')).toHaveText('Connected')
    const glass = page.frameLocator('#glass')
    await expect(glass.getByRole('main', { name: 'Home view' })).toBeVisible()

    // As in pnpm-dev.e2e.ts: press until focus shows, then go to Calendar, the bottom row's second.
    const focused = glass.locator('[data-focused="true"]')
    await expect(async () => {
      await page.keyboard.press('ArrowRight')
      await expect(focused).toHaveCount(1, { timeout: 300 })
    }).toPass({ timeout: 15_000 })
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await expect(focused).toHaveAttribute('data-icon', 'Calendar')
    await page.keyboard.press('Enter')
    await expect(glass.getByRole('region', { name: 'Calendar' })).toBeVisible()

    // No link yet: the host answers that none is set, through Calendar's own socket.
    const unset = glass.getByText('No calendar yet.', { exact: false })
    await expect(unset).toBeVisible()

    // The phone remote sets the link, as its sheet does; Calendar loads it at once.
    remote = await ControlClient.connect(await connectWebSocket(remoteAddress), DEV_PAIRING_TOKEN)
    remote.setSetting('calendarLink', feed)
    await expect(glass.getByText('Lunch with Sam')).toBeVisible()
    await expect(unset).toBeHidden()
    await page.keyboard.press('ArrowDown')
    await expect(glass.getByText('Standup · 9 AM')).toBeVisible()

    // Removed: Calendar shows no events, and says why.
    remote.setSetting('calendarLink', null)
    await expect(unset).toBeVisible()
    await expect(glass.getByText('Standup · 9 AM')).toBeHidden()
  } finally {
    remote?.close()
    server.closeAllConnections()
    server.close()
  }
})
