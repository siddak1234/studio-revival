import { expect, type Frame, type Page } from '@playwright/test'
import type { Input } from '@studio/bridge'
import { devPorts } from '@studio/config/dev-ports'
import { test } from './harness.ts'

/**
 * Inputs can reach the glass faster than React draws, as after a stall on Wi-Fi. Through the dev
 * remote and the host, whether two inputs arrive in one task is up to the network, so these
 * tests hand the shell two control events on the glass's own socket in one task, as the host's
 * messages would arrive together; the bridge client reads them as it reads the host's.
 */

/** Runs in each frame before its scripts: keeps every WebSocket the frame opens in `sockets`. */
function keepSockets() {
  const sockets: WebSocket[] = []
  Object.assign(window, { sockets })
  window.WebSocket = class extends WebSocket {
    constructor(...args: ConstructorParameters<typeof WebSocket>) {
      super(...args)
      sockets.push(this)
    }
  }
}

/** Hands the shell `inputs` as control events from the host, all in one task. */
async function sendTogether(glass: Frame, inputs: Input[]) {
  await glass.evaluate((inputs) => {
    const { sockets } = window as unknown as { sockets: WebSocket[] }
    const socket = sockets.findLast((s) => s.readyState === WebSocket.OPEN)
    if (!socket) throw new Error('the glass has no open socket')
    for (const data of inputs) {
      const message = JSON.stringify({ kind: 'event', topic: 'control', data })
      socket.dispatchEvent(new MessageEvent('message', { data: message }))
    }
  }, inputs)
}

/** Opens the preview at `harness`, with the home view's focus on Clock and Closet open over it. */
async function openClosetOverClock(page: Page, harness: string) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`page: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  await page.addInitScript(keepSockets)
  await page.goto(harness)
  await expect(page.locator('#status')).toHaveText('Connected')
  const glass = page.frameLocator('#glass')
  const home = glass.getByRole('main', { name: 'Home view' })
  await expect(home).toBeVisible()
  const frame = page.frames().find((f) => f.url().startsWith(`http://localhost:${devPorts.home}/`))
  if (!frame) throw new Error('no glass frame')

  // The home view joins the host just after its first render: press until focus shows,
  // then move to the row's first icon and down to Clock.
  const focused = glass.locator('[data-focused="true"]')
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(focused).toHaveCount(1, { timeout: 300 })
  }).toPass({ timeout: 15_000 })
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowDown')
  await expect(focused).toHaveAttribute('data-icon', 'Clock')

  await page.keyboard.press('c')
  const closet = glass.getByRole('main', { name: 'Closet' })
  const closetFocus = closet.locator('button[style*="outline"]')
  // Closet takes input once its code has loaded: press until its focus shows, then go back to the
  // first category.
  await expect(async () => {
    await page.keyboard.press('ArrowRight')
    await expect(closetFocus).toHaveCount(1, { timeout: 300 })
  }).toPass({ timeout: 15_000 })
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
  await expect(closetFocus).toHaveText('Dresses')
  return { errors, frame, home, focused, closet, closetFocus }
}

test("inputs that arrive together are routed in order: the Right after Back moves the home view's focus", async ({
  page,
  harness,
}) => {
  const { errors, frame, home, focused, closet } = await openClosetOverClock(page, harness)
  await sendTogether(frame, [{ action: 'back' }, { action: 'right' }])
  await expect(home).toBeVisible()
  await expect(closet).toHaveCount(0)
  // Routed by what React had drawn, the Right would have gone to the closing Closet.
  await expect(focused).toHaveAttribute('data-icon', 'Fitness')
  expect(errors).toEqual([])
})

test('Back and Open Closet that arrive together open Closet afresh, at rest', async ({
  page,
  harness,
}) => {
  const { errors, frame, closet, closetFocus } = await openClosetOverClock(page, harness)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(closet.getByText('Trying on: Crew Tee in Black')).toBeVisible()
  await expect(closetFocus).toHaveText('Tops')

  await sendTogether(frame, [{ action: 'back' }, { action: 'openApp', app: 'closet' }])
  // React draws the close and the opening at once; Closet still starts again at the board's
  // initial state, with no focus.
  await expect(closet.getByText('Trying on: Wrap Dress in Black')).toBeVisible()
  await expect(closetFocus).toHaveCount(0)
  expect(errors).toEqual([])
})
