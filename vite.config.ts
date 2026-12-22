import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // OBS 28-30 renders the tip overlay (/overlay/live) in Chrome 103.
  build: { target: ['es2022', 'chrome103', 'edge103', 'firefox104', 'safari16'] },
})
