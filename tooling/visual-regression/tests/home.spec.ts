import { expect, test } from '@playwright/test'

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
