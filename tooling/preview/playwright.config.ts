import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'
import { devPorts } from '@studio/config/dev-ports'

/**
 * The Phase 0 gate's "pnpm dev runs the shell on the Mac" (plan p. 21), as a test: it starts
 * `pnpm dev` from the repository root and drives the preview harness in the same Firefox 143
 * beta build as the visual tests (decision 19). Install that engine once with
 * `pnpm --filter @studio/preview exec playwright install firefox-beta`.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  forbidOnly: true,
  // One test at a time: every page joins the one mock host, which sends the remote's input to each
  // UI socket, so two tests at once would drive each other's glass.
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${devPorts.preview}`,
    browserName: 'firefox',
    channel: 'firefox-beta',
    viewport: { width: 1200, height: 1000 },
    // Firefox's own fake camera, opened without a prompt: the Camera app takes its photos from it,
    // as from the mirror's camera on the glass.
    launchOptions: {
      firefoxUserPrefs: {
        'media.navigator.streams.fake': true,
        'media.navigator.permission.disabled': true,
      },
    },
  },
  webServer: {
    command: 'pnpm dev',
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    url: `http://localhost:${devPorts.preview}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
