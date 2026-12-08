import { expect, test } from '@playwright/test'
import { devPorts } from '@studio/config/dev-ports'

test('pnpm dev runs the shell, driven by the dev remote through the mock host', async ({
  page,
  request,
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
  await page.goto('/')
  await expect(page.locator('#status')).toHaveText('Connected')
  const glass = page.frameLocator('#glass')
  const home = glass.getByRole('main', { name: 'Home view' })
  await expect(home).toBeVisible()
  const frame = page.frames().find((f) => f.url().startsWith(`http://localhost:${devPorts.home}/`))
  expect(await frame?.evaluate(() => [innerWidth, innerHeight])).toEqual([1080, 1920])

  // The home view joins the mock host just after its first render: press until focus shows,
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

  await page.keyboard.press('c')
  await expect(glass.getByRole('main', { name: 'Closet' })).toBeVisible()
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
