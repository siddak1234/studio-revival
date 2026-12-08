import { defineConfig } from '@playwright/test'

/** The built home view's preview server, for the glass's screens. */
const GLASS_PORT = 4173
/** The built phone remote's preview server. */
const REMOTE_PORT = 4174

/** The engine of every screenshot (decision 19), at one device pixel per CSS px. */
const gecko143 = { browserName: 'firefox', channel: 'firefox-beta', deviceScaleFactor: 1 } as const

/**
 * Screenshot tests of the built home view and Closet at the panel's 1080x1920 (plan p. 21), and of
 * the built phone remote at its board's 390x844 in a project of its own (FUP1-20,
 * docs/research/findings.md), all in Playwright's closest build to GeckoView 143: the patched
 * Firefox 143.0b10 beta, picked under decision 19 (desktop Firefox 143.0.4 is the release build of
 * the same line). This is a desktop build, not GeckoView on Android 6, so the snapshots that pass a
 * gate are taken on the unit; these catch regressions on the Mac. The remote runs in the phone's
 * browser, not on the glass: its baseline catches its regressions on the Mac and says nothing of
 * how a phone draws it. A changed pixel fails, whatever its colour (threshold 0); Playwright still
 * skips pixels it judges to be anti-aliasing. Install the engine once with
 * `pnpm --filter @studio/visual-regression exec playwright install firefox-beta`.
 */
export default defineConfig({
  testDir: 'tests',
  forbidOnly: true,
  reporter: 'list',
  projects: [
    {
      // The glass's screens, at the panel's size.
      name: 'gecko-143',
      testIgnore: 'remote.spec.ts',
      use: {
        ...gecko143,
        baseURL: `http://localhost:${GLASS_PORT}`,
        viewport: { width: 1080, height: 1920 },
      },
    },
    {
      // The phone remote, at its board's size.
      name: 'gecko-143-phone',
      testMatch: 'remote.spec.ts',
      use: {
        ...gecko143,
        baseURL: `http://localhost:${REMOTE_PORT}`,
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  expect: { toHaveScreenshot: { maxDiffPixels: 0, threshold: 0, animations: 'disabled' } },
  // Playwright starts both servers before any test, whichever project a run selects (a project
  // cannot have a server of its own), so a run of either project needs both ports free
  // (remote/README.md, Choices).
  webServer: [
    {
      command: `pnpm --filter @studio/app-home run build && pnpm --filter @studio/app-home exec vite preview --port ${GLASS_PORT} --strictPort`,
      url: `http://localhost:${GLASS_PORT}`,
      reuseExistingServer: false,
    },
    {
      command: `pnpm --filter @studio/remote run build && pnpm --filter @studio/remote exec vite preview --port ${REMOTE_PORT} --strictPort`,
      url: `http://localhost:${REMOTE_PORT}`,
      reuseExistingServer: false,
    },
  ],
})
