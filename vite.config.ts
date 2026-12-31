import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // OBS 28-30 renders the tip overlay (/overlay/live) in Chrome 103.
  build: {
    target: ['es2022', 'chrome103', 'edge103', 'firefox104', 'safari16'],
    // One stylesheet: pages share classes, and the order they load in must not matter.
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        // Libraries in a file of their own, so a new version of the wallet doesn't download them again.
        codeSplitting: {
          groups: [{ name: 'vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|@tanstack|axios)[\\/]/ }],
        },
      },
    },
  },
})
