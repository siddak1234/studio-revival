import { devPorts } from '@studio/config/dev-ports'
import { fontLicensePlugin } from '@studio/ui/font-licenses'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // The remote bundles Inter too, so its build ships the licence beside it (Phase 0 choices).
  plugins: [react(), fontLicensePlugin()],
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { port: devPorts.remote, strictPort: true },
  // build.target stays Vite 8's default: the remote runs in the phone's browser, not on the glass.
})
