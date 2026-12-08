import { expect, type Locator, type Page } from '@playwright/test'
import { RECORDED_SERVICES, recordedAnswer } from '@studio/data/testing'

/** The moment every screen is drawn at: 9:41 AM in Cupertino on Tuesday, December 8, 2026. */
export const DRAWN_AT = new Date('2026-12-08T17:41:00Z')

/**
 * Freezes the page's clock at DRAWN_AT and answers the web services the apps call with recorded
 * answers, so no screenshot depends on the time or on a service: GeoJS with Cupertino, and the
 * National Weather Service with its forecast for Cupertino recorded on 2026-12-08.
 */
export async function useRecordedWorld(page: Page): Promise<void> {
  await page.clock.setFixedTime(DRAWN_AT)
  for (const pattern of RECORDED_SERVICES) {
    await page.route(pattern, (route) => {
      const answer = recordedAnswer(route.request().url())
      return answer === null ? route.fulfill({ status: 404, body: '{}' }) : route.fulfill(answer)
    })
  }
}

/** The Capability API address the page is given; it resolves nowhere, as the page's host is a stand-in. */
const BRIDGE = 'ws://host.invalid/ui'

/**
 * Opens the built home view on the app `id` (`?open=`), with a stand-in for the Capability API host
 * inside the page (Playwright's routeWebSocket): it welcomes the shell's hello, then relays the
 * phone remote's `inputs` to the open app, one at a time, as glass-host relays the remote's. After
 * each input, `after` must show, so an input the app missed fails the test rather than its
 * screenshot. No host runs and no port is bound.
 */
export async function openApp(
  page: Page,
  id: string,
  window: string,
  steps: ReadonlyArray<{ input: string; after: (page: Page) => Locator }> = [],
): Promise<void> {
  let relay: (action: string) => void = () => {
    throw new Error('the shell never connected to the stand-in host')
  }
  await useRecordedWorld(page)
  await page.routeWebSocket(BRIDGE, (host) => {
    host.onMessage((message) => {
      if ((JSON.parse(String(message)) as { kind?: unknown }).kind === 'hello') {
        host.send(JSON.stringify({ kind: 'welcome', version: 1 }))
      }
    })
    relay = (action) =>
      host.send(JSON.stringify({ kind: 'event', topic: 'control', data: { action } }))
  })
  await page.goto(`/?open=${id}&bridge=${encodeURIComponent(BRIDGE)}`)
  // The app's code loads after the shell's: wait for its window.
  await expect(page.getByRole('region', { name: window })).toBeVisible()
  for (const { input, after } of steps) {
    // Two frames, so that the app has subscribed to its input (a passive effect) before it comes.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )
    relay(input)
    await expect(after(page)).toBeVisible()
  }
  await page.evaluate(async () => {
    await document.fonts.ready
  })
}
