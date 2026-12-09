import { expect, test } from '@playwright/test'
import { openHome } from './glass.ts'

test('the home view at rest matches its baseline', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('main', { name: 'Home view' })).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  const box = await page.getByRole('main', { name: 'Home view' }).boundingBox()
  expect(box).toEqual({ x: 0, y: 0, width: 1080, height: 1920 })
  await expect(page).toHaveScreenshot('home.png')
})

test('the home view shows how to pair while no phone is paired', async ({ page }) => {
  await openHome(page, (p) => p.getByRole('dialog', { name: 'Connect your phone' }), [], {
    phones: 0,
  })
  await expect(page).toHaveScreenshot('home-pairing.png')
})

test("the home view shows the speaker's level as the remote's volume buttons move it", async ({
  page,
}) => {
  await openHome(page, (p) => p.getByRole('main', { name: 'Home view' }), [
    // From the stand-in's half: one of sixteen steps up.
    { input: 'volumeUp', after: (p) => p.getByRole('status', { name: 'Volume 56%' }) },
  ])
  await expect(page).toHaveScreenshot('home-volume.png')
})
