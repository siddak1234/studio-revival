import { fileURLToPath } from 'node:url'
import { appRegistry } from '@studio/config/app-registry'
import { devPorts } from '@studio/config/dev-ports'
import { dataLicensePlugin } from '@studio/data/licenses'
import { fontLicensePlugin } from '@studio/ui/font-licenses'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // The one web bundle (decision 14, docs/plan/README.md): every app under apps/ is found through
  // its manifest.
  plugins: [
    react(),
    appRegistry({ appsDir: fileURLToPath(new URL('..', import.meta.url)) }),
    fontLicensePlugin(),
    dataLicensePlugin(),
  ],
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { port: devPorts.home, strictPort: true },
  // build.target stays Vite 8's default (Firefox 114 and later, WEB-27). Pin it to the glass's
  // engine once decision 1 (docs/plan/README.md) picks that engine.
})
