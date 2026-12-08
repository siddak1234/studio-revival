import { expect, test } from '@playwright/test'

test('Closet at rest matches its baseline', async ({ page }) => {
  // The shell opens the app ?open= names at start (apps/home/src/main.tsx).
  await page.goto('/?open=closet')
  const closet = page.getByRole('main', { name: 'Closet' })
  // Closet's code loads after the shell's: wait for its controls.
  await expect(closet.getByRole('region', { name: 'Closet controls' })).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  const box = await closet.boundingBox()
  expect(box).toEqual({ x: 0, y: 0, width: 1080, height: 1920 })
  await expect(page).toHaveScreenshot('closet.png')
})
