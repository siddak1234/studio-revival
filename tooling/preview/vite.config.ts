import { defineConfig } from 'vite'
import { mockHost } from './mock/plugin.ts'

export default defineConfig({
  plugins: [mockHost()],
})
