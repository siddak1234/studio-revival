import { expect, test } from '@playwright/test'

/**
 * React's report of an error a boundary caught, as Firefox logs it: it names the component that
 * threw and the boundary that caught it (the error itself shows only as "Error").
 */
const caught = (error: string) =>
  error.includes('The above error occurred in the <Closet> component.') &&
  error.includes('using the error boundary you provided, AppBoundary.')

test('an app that throws while rendering sends the shell back to the home view', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`page: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  // Vite serves Closet's module to the home view; serve instead one whose root component throws,
  // as an unfinished app might. Nothing else changes.
  await page.route(
    (url) => url.pathname.endsWith('/apps/closet/src/index.tsx'),
    (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: "export default function Closet() { throw new Error('Closet failed to render') }",
      }),
  )

  await page.goto('/')
  await expect(page.locator('#status')).toHaveText('Connected')
  const glass = page.frameLocator('#glass')
  const home = glass.getByRole('main', { name: 'Home view' })
  await expect(home).toBeVisible()
  // The home view joins the mock host just after its first render: press until focus shows.
  const focused = glass.locator('[data-focused="true"]')
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(focused).toHaveCount(1, { timeout: 300 })
  }).toPass({ timeout: 15_000 })
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
  await expect(focused).toHaveAttribute('data-icon', 'Gallery')

  await page.keyboard.press('c')
  // React reports the error AppBoundary caught; by then the shell has gone back home.
  await expect.poll(() => errors.some(caught)).toBe(true)
  await expect(home).toBeVisible()
  await expect(glass.getByRole('main', { name: 'Closet' })).toHaveCount(0)
  await expect(focused).toHaveAttribute('data-icon', 'Gallery')
  // The home view still takes the remote's input.
  await page.keyboard.press('ArrowRight')
  await expect(focused).toHaveAttribute('data-icon', 'Music')
  expect(errors.filter((error) => !caught(error))).toEqual([])
})
