import { expect, type Page } from '@playwright/test'
import { test } from './harness.ts'

/**
 * React's report of an error a boundary caught, as Firefox logs it: it names the component that
 * threw and the boundary that caught it (the error itself shows only as "Error").
 */
const caught = (component: string) => (error: string) =>
  error.includes(`The above error occurred in the <${component}> component.`) &&
  error.includes('using the error boundary you provided, AppBoundary.')

/** Collects the page's errors and the errors it logs. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`page: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  return errors
}

/**
 * Vite serves each app's module to the home view; serve instead, for `app`, the module `body`
 * gives, as an unfinished app might be. `body` gets the address of the React Vite serves the app
 * with, so that a stand-in that uses React shares the shell's.
 */
async function swapModule(page: Page, app: string, body: (react: string) => string) {
  await page.route(
    (url) => url.pathname.endsWith(`/apps/${app}/src/index.tsx`),
    async (route) => {
      const response = await route.fetch()
      // Vite's pre-bundled dependencies share one version hash, ?v=.
      const hash = /\/node_modules\/\.vite\/deps\/[\w-]+\.js\?v=(\w+)/.exec(await response.text())
      if (!hash) throw new Error(`${app}'s module imports no pre-bundled dependency`)
      await route.fulfill({
        response,
        body: body(`/node_modules/.vite/deps/react.js?v=${hash[1]}`),
      })
    },
  )
}

/**
 * A root component named `name` that subscribes to its input and, once an input has armed it,
 * throws while it is being removed, as an effect's cleanup might that stops a camera. Before it is
 * armed it throws nothing, so React's development double run of each effect at mount passes.
 */
const throwsWhenRemoved = (name: string) => (react: string) =>
  `
import React from ${JSON.stringify(react)}
export default function ${name}({ onInput }) {
  const [armed, arm] = React.useState(false)
  React.useEffect(() => onInput(() => arm(true)), [onInput])
  React.useEffect(() => {
    if (!armed) return undefined
    return () => {
      throw new Error('${name} failed to close')
    }
  }, [armed])
  return React.createElement('p', null, armed ? '${name} armed' : '${name} ready')
}
`

/** Opens the preview at `harness` and moves the home view's focus to Gallery, its first icon. */
async function startAtGallery(page: Page, harness: string) {
  await page.goto(harness)
  await expect(page.locator('#status')).toHaveText('Connected')
  const glass = page.frameLocator('#glass')
  const home = glass.getByRole('main', { name: 'Home view' })
  await expect(home).toBeVisible()
  // The home view joins the host just after its first render: press until focus shows.
  const focused = glass.locator('[data-focused="true"]')
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(focused).toHaveCount(1, { timeout: 300 })
  }).toPass({ timeout: 15_000 })
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
  await expect(focused).toHaveAttribute('data-icon', 'Gallery')
  return { glass, home, focused }
}

test('an app that throws while rendering sends the shell back to the home view', async ({
  page,
  harness,
}) => {
  const errors = collectErrors(page)
  await swapModule(
    page,
    'closet',
    () => "export default function Closet() { throw new Error('Closet failed to render') }",
  )
  const { glass, home, focused } = await startAtGallery(page, harness)

  await page.keyboard.press('c')
  // React reports the error AppBoundary caught; by then the shell has gone back home.
  await expect.poll(() => errors.some(caught('Closet'))).toBe(true)
  await expect(home).toBeVisible()
  await expect(glass.getByRole('main', { name: 'Closet' })).toHaveCount(0)
  await expect(focused).toHaveAttribute('data-icon', 'Gallery')
  // The home view still takes the remote's input.
  await page.keyboard.press('ArrowRight')
  await expect(focused).toHaveAttribute('data-icon', 'Music')
  expect(errors.filter((error) => !caught('Closet')(error))).toEqual([])
})

test('an app that throws while it closes leaves the home view drawn and driven', async ({
  page,
  harness,
}) => {
  const errors = collectErrors(page)
  await swapModule(page, 'closet', throwsWhenRemoved('Closet'))
  const { glass, home, focused } = await startAtGallery(page, harness)

  await page.keyboard.press('c')
  // The stand-in takes input once its code has loaded: press until it shows it is armed.
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(glass.getByText('Closet armed')).toBeVisible({ timeout: 300 })
  }).toPass({ timeout: 15_000 })

  await page.keyboard.press('Escape')
  // Without a boundary that outlives Closet, React would remove the whole shell here.
  await expect(home).toBeVisible()
  await expect(glass.getByRole('main', { name: 'Closet' })).toHaveCount(0)
  await expect.poll(() => errors.some(caught('Closet'))).toBe(true)
  await expect(focused).toHaveAttribute('data-icon', 'Gallery')
  await page.keyboard.press('ArrowRight')
  await expect(focused).toHaveAttribute('data-icon', 'Music')
  expect(errors.filter((error) => !caught('Closet')(error))).toEqual([])
})

test('an app that throws while Open Closet replaces it leaves Closet opened, at rest', async ({
  page,
  harness,
}) => {
  const errors = collectErrors(page)
  await swapModule(page, 'clock', throwsWhenRemoved('Clock'))
  const { glass, focused } = await startAtGallery(page, harness)

  await page.keyboard.press('ArrowDown')
  await expect(focused).toHaveAttribute('data-icon', 'Clock')
  await page.keyboard.press('Enter')
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(glass.getByText('Clock armed')).toBeVisible({ timeout: 300 })
  }).toPass({ timeout: 15_000 })

  await page.keyboard.press('c')
  const closet = glass.getByRole('main', { name: 'Closet' })
  await expect(closet.getByText('Trying on: Wrap Dress in Black')).toBeVisible()
  await expect(glass.getByText('Clock armed')).toHaveCount(0)
  await expect.poll(() => errors.some(caught('Clock'))).toBe(true)
  // Closet takes the remote's input.
  const closetFocus = closet.locator('button[style*="outline"]')
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(closetFocus).toHaveCount(1, { timeout: 300 })
  }).toPass({ timeout: 15_000 })
  expect(errors.filter((error) => !caught('Clock')(error))).toEqual([])
})
