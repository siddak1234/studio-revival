import { devPorts } from '@studio/config/dev-ports'
import { defineConfig } from 'vite'
import { mockHost } from './mock/plugin.ts'

export default defineConfig({
  plugins: [mockHost()],
  server: { port: devPorts.preview, strictPort: true },
})
