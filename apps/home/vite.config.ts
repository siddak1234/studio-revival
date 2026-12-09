import { fileURLToPath } from 'node:url'
import { appRegistry } from '@studio/config/app-registry'
import { devPorts } from '@studio/config/dev-ports'
import { dataLicensePlugin } from '@studio/data/licenses'
import { fontLicensePlugin } from '@studio/ui/font-licenses'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { homeLicensePlugin } from './build/licenses.ts'

export default defineConfig({
  // The one web bundle (decision 14, docs/plan/README.md): every app under apps/ is found through
  // its manifest.
  plugins: [
    react(),
    appRegistry({ appsDir: fileURLToPath(new URL('..', import.meta.url)) }),
    fontLicensePlugin(),
    dataLicensePlugin(),
    homeLicensePlugin(),
  ],
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { port: devPorts.home, strictPort: true },
  // The glass's engine (decision 1, docs/plan/README.md): GeckoView 144, or 143 if 144 fails on the
  // unit, so the bundle is built for the older of the two (WEB-27).
  build: { target: 'firefox143' },
})
