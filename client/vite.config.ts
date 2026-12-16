import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// PORT is set only by the browser test (playwright.config.ts), which starts its own server.
const api = `http://localhost:${process.env.PORT ?? 3001}`

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true, // stop with an error if 5173 is taken, instead of moving to another port
    proxy: { '/api': api },
  },
})
