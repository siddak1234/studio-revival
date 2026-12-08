import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'
import { devPorts } from '@studio/config/dev-ports'
import type { HostOption } from './e2e/harness.ts'
import mockHostConfig from './playwright.config.ts'

/**
 * The end-to-end scenarios of playwright.config.ts, run against glass-host's Kotlin core in place of
 * the mock host, to show that the UI cannot tell the two apart (decision 12, docs/plan/README.md;
 * plan p. 6: "Swap GeckoView for an updated WebView, or the whole host, and the UI is unaffected").
 * `pnpm dev` serves the home view and the harness as before; Gradle runs the core on this Mac as a
 * dev host (device/glass-host/README.md) on the ports in devPorts; the harness's query string points
 * its glass and dev remote at it, and each test checks that they joined it (e2e/harness.ts). A config
 * of its own, so that `pnpm test:e2e` needs no JDK. Run with `pnpm test:e2e:glass-host`.
 */
export default defineConfig<HostOption>(mockHostConfig, {
  use: {
    host: {
      ui: `ws://127.0.0.1:${devPorts.glassHostUi}/ui`,
      remote: `ws://127.0.0.1:${devPorts.glassHostRemote}/remote`,
    },
  },
  webServer: {
    command: `./gradlew --no-daemon --quiet :core:runDevHost --args="--ui-port ${devPorts.glassHostUi} --remote-port ${devPorts.glassHostRemote}"`,
    cwd: fileURLToPath(new URL('../../device/glass-host', import.meta.url)),
    // Playwright waits on one port, /remote's: GlassServer.start binds /ui and starts /remote only
    // once /ui listens, so when /remote accepts connections, /ui does too.
    port: devPorts.glassHostRemote,
    reuseExistingServer: false,
    // A first run may download Gradle and the dependencies, and compiles the core.
    timeout: 300_000,
  },
})
