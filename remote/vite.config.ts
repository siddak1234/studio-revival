import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: { dedupe: ['react', 'react-dom'] },
  // build.target stays Vite 8's default: the remote runs in the phone's browser, not on the glass.
})
