import { expect } from '@playwright/test'
import { devPorts } from '@studio/config/dev-ports'
import { test } from './harness.ts'

test('pnpm dev runs the shell, driven by the dev remote through the host', async ({
  page,
  request,
  harness,
  host,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`page: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })

  // `pnpm dev` starts the home view and the preview together; the harness frames the home view.
  await expect
    .poll(
      async () =>
        (await request.get(`http://localhost:${devPorts.home}/`).catch(() => null))?.status(),
      {
        timeout: 30_000,
      },
    )
    .toBe(200)
  await page.goto(harness)
  await expect(page.locator('#status')).toHaveText('Connected')
  // The panel names the host: its own mock host, or the one the harness's query string gives.
  await expect(page.locator('#host')).toHaveText(
    host ? `Host: ${host.ui} and ${host.remote}.` : 'Mock host: /ui and /remote.',
  )
  const glass = page.frameLocator('#glass')
  const home = glass.getByRole('main', { name: 'Home view' })
  await expect(home).toBeVisible()
  const frame = page.frames().find((f) => f.url().startsWith(`http://localhost:${devPorts.home}/`))
  expect(await frame?.evaluate(() => [innerWidth, innerHeight])).toEqual([1080, 1920])

  // The home view joins the host just after its first render: press until focus shows,
  // then move to the row's first icon, so the presses that landed early do not matter.
  const focused = glass.locator('[data-focused="true"]')
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(focused).toHaveCount(1, { timeout: 300 })
  }).toPass({ timeout: 15_000 })
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
  await expect(focused).toHaveAttribute('data-icon', 'Gallery')

  await page.keyboard.press('ArrowDown')
  await expect(focused).toHaveAttribute('data-icon', 'Clock')
  await page.keyboard.press('Enter')
  await expect(glass.getByRole('main', { name: 'Clock' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(home).toBeVisible()
  await expect(focused).toHaveAttribute('data-icon', 'Clock')

  // Open Closet: the shell passes it the arrows and Select, and keeps Back and Home.
  await page.keyboard.press('c')
  const closet = glass.getByRole('main', { name: 'Closet' })
  await expect(closet).toBeVisible()
  const closetFocus = closet.locator('button[style*="outline"]')
  // Closet takes input once its code has loaded: press until its focus shows, then move to the
  // first category, so the presses that landed early do not matter.
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(closetFocus).toHaveCount(1, { timeout: 300 })
  }).toPass({ timeout: 15_000 })
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
  await expect(closetFocus).toHaveText('Dresses')
  // The board's focus style: outline:4px solid #fff;outline-offset:5px.
  await expect(closetFocus).toHaveCSS('outline-style', 'solid')
  await expect(closetFocus).toHaveCSS('outline-width', '4px')
  await expect(closetFocus).toHaveCSS('outline-color', 'rgb(255, 255, 255)')
  await expect(closetFocus).toHaveCSS('outline-offset', '5px')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(closet.getByText('Trying on: Crew Tee in Black')).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(closetFocus).toHaveAttribute('aria-label', 'Navy')
  await page.keyboard.press('Enter')
  await expect(closet.getByText('Trying on: Crew Tee in Navy')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(home).toBeVisible()
  // The arrows went to Closet, so the home view's focus is where it was.
  await expect(focused).toHaveAttribute('data-icon', 'Clock')
  // Closet opens at rest each time.
  await page.keyboard.press('c')
  await expect(closet.getByText('Trying on: Wrap Dress in Black')).toBeVisible()
  await expect(closetFocus).toHaveCount(0)
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(home).toBeVisible()

  const catalog = await request.get('/api/catalog/categories')
  expect(catalog.status()).toBe(200)
  const forecast = await request.get(
    '/api/weather-proxy/forecast?latitude=39.7456&longitude=-97.0892',
  )
  expect(forecast.status()).toBe(200)
  expect(errors).toEqual([])
})
