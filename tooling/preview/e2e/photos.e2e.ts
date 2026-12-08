import { expect, type Page } from '@playwright/test'
import { ControlClient, connectWebSocket, type Photo } from '@studio/bridge'
import { devPorts } from '@studio/config/dev-ports'
import { SAMPLE_PHOTOS } from '@studio/media/testing'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { hostAddresses } from '../src/host.ts'
import { test } from './harness.ts'

/** Presses `key` `times` times, as the dev remote's keyboard does. */
async function press(page: Page, key: string, times = 1) {
  for (let i = 0; i < times; i++) await page.keyboard.press(key)
}

test('photos from the phone and the Camera app reach Photos, and Share sends one to the phones', async ({
  page,
  harness,
  host,
  baseURL,
}) => {
  const sample = SAMPLE_PHOTOS[0]
  if (!sample?.full) throw new Error('no sample photo')
  const remoteAddress = (host ?? hostAddresses('', new URL(baseURL ?? '').host)).remote
  // A phone remote of the test's own, beside the harness's dev remote, as the owner's phone.
  const phone = await ControlClient.connect(
    await connectWebSocket(remoteAddress),
    DEV_PAIRING_TOKEN,
  )
  const received: Array<[Photo, Uint8Array]> = []
  phone.onPhoto((photo, jpeg) => received.push([photo, jpeg]))
  try {
    // The phone sends a photo, as its sheet's Upload Photos does; taken long before the camera's.
    const fromPhone = await phone.sendPhoto({
      full: sample.full,
      thumbnail: sample.thumbnail,
      width: 1080,
      height: 1440,
      taken: '2026-01-01T09:00:00Z',
    })
    expect(fromPhone).toMatchObject({ source: 'phone', width: 1080, height: 1440 })

    await page.goto(harness)
    await expect(page.locator('#status')).toHaveText('Connected')
    const glass = page.frameLocator('#glass')
    await expect(glass.getByRole('main', { name: 'Home view' })).toBeVisible()
    // As in pnpm-dev.e2e.ts: press until focus shows, then go to the row's first icon, Gallery.
    const focused = glass.locator('[data-focused="true"]')
    await expect(async () => {
      await page.keyboard.press('ArrowRight')
      await expect(focused).toHaveCount(1, { timeout: 300 })
    }).toPass({ timeout: 15_000 })
    await press(page, 'ArrowLeft', 4)
    await expect(focused).toHaveAttribute('data-icon', 'Gallery')

    // Camera, the bottom row's last icon: it starts the camera, and Select takes a photo.
    await press(page, 'ArrowDown', 2)
    await press(page, 'ArrowRight', 3)
    await expect(focused).toHaveAttribute('data-icon', 'Camera')
    await press(page, 'Enter')
    await expect(glass.getByRole('region', { name: 'Camera' })).toBeVisible()
    const frame = page
      .frames()
      .find((f) => f.url().startsWith(`http://localhost:${devPorts.home}/`))
    if (!frame) throw new Error('no glass frame')
    await expect
      .poll(() => frame.evaluate(() => document.querySelector('video')?.readyState ?? 0), {
        timeout: 15_000,
      })
      .toBeGreaterThanOrEqual(2)
    await press(page, 'Enter')
    await expect(glass.getByText('Saved to Photos')).toBeVisible({ timeout: 15_000 })

    // Photos, from Gallery: both photos, the camera's first, as the newest.
    await press(page, 'Escape')
    await expect(glass.getByRole('main', { name: 'Home view' })).toBeVisible()
    await press(page, 'ArrowLeft', 4)
    await press(page, 'ArrowUp', 2)
    await expect(focused).toHaveAttribute('data-icon', 'Gallery')
    await press(page, 'Enter')
    const tiles = glass.locator('[data-photo]')
    await expect(tiles).toHaveCount(2)
    await expect(tiles.nth(1)).toHaveAttribute('data-photo', fromPhone.id)
    await expect(tiles.locator('img')).toHaveCount(2)

    // The camera's photo, open; Share, focused with down, sends it to both paired phones.
    await press(page, 'Enter')
    await expect(glass.getByText('Today')).toBeVisible()
    await press(page, 'ArrowDown')
    await press(page, 'Enter')
    await expect(glass.getByText('Sent to 2 phones')).toBeVisible()
    await expect.poll(() => received.length).toBe(1)
    const [photo, jpeg] = received[0] as [Photo, Uint8Array]
    expect(photo.source).toBe('mirror')
    expect([...jpeg.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff])
  } finally {
    phone.close()
  }
})
