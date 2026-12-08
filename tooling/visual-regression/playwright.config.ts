import { defineConfig } from '@playwright/test'

const PORT = 4173

/**
 * Screenshot tests of the built home view at the panel's 1080x1920 (plan p. 21), in Playwright's
 * Firefox 143 beta build, the nearest desktop engine to GeckoView 143 (decision 19). This is a
 * desktop build, not GeckoView on Android 6, so the snapshots that pass a gate are taken on the
 * unit; these catch regressions on the Mac. Install the engine once with
 * `pnpm --filter @studio/visual-regression exec playwright install firefox-beta`.
 */
export default defineConfig({
  testDir: 'tests',
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    {
      name: 'gecko-143',
      use: {
        browserName: 'firefox',
        channel: 'firefox-beta',
        viewport: { width: 1080, height: 1920 },
        deviceScaleFactor: 1,
      },
    },
  ],
  expect: { toHaveScreenshot: { maxDiffPixels: 0, animations: 'disabled' } },
  webServer: {
    command: `pnpm --filter @studio/app-home run build && pnpm --filter @studio/app-home exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
})
