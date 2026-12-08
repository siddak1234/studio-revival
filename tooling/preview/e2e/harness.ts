import { test as base, expect } from '@playwright/test'
import { RECORDED_SERVICES, recordedAnswer } from '@studio/data/testing'
import { type HostAddresses, hostAddresses } from '../src/host.ts'

/** The host a config points the harness at (playwright.glass-host.config.ts), or null for its own mock host. */
export interface HostOption {
  host: HostAddresses | null
}

interface HarnessFixtures {
  /** The harness's address, whose query string points its glass and dev remote at `host`. */
  harness: string
  /** Checks after each test that the pages joined `host`, and no other. */
  joinsHost: undefined
  /** Answers the web services the apps call with recorded answers: no scenario reaches the internet. */
  recordedServices: undefined
}

/**
 * Playwright's `test`, for the end-to-end scenarios, which run against either host: each opens the
 * harness at `harness`. After each test, every WebSocket the page and its frames opened to a /ui
 * or a /remote must have gone to `host`, and both to it, so a run meant for glass-host's core
 * cannot pass on the mock host, which `pnpm dev` serves too.
 */
export const test = base.extend<HostOption & HarnessFixtures>({
  host: [null, { option: true }],
  harness: async ({ host }, use) => {
    await use(host ? `/?${new URLSearchParams({ ui: host.ui, remote: host.remote })}` : '/')
  },
  joinsHost: [
    async ({ page, host, baseURL }, use) => {
      const opened: string[] = []
      page.on('websocket', (socket) => opened.push(socket.url()))
      await use(undefined)
      const expected = host ?? hostAddresses('', new URL(baseURL ?? '').host)
      // Vite's own sockets, for hot reload, are at /.
      const joined = opened.filter((url) => ['/ui', '/remote'].includes(new URL(url).pathname))
      expect(new Set(joined)).toEqual(new Set([expected.ui, expected.remote]))
    },
    { auto: true },
  ],
  recordedServices: [
    async ({ page }, use) => {
      for (const pattern of RECORDED_SERVICES) {
        await page.route(pattern, (route) => {
          const answer = recordedAnswer(route.request().url())
          return answer === null
            ? route.fulfill({ status: 404, body: '{}' })
            : route.fulfill(answer)
        })
      }
      await use(undefined)
    },
    { auto: true },
  ],
})
