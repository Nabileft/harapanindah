import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE ?? (process.env.VERCEL ? '/' : '/harapanindah/'),
  plugins: [react(), tailwindcss()],
  build: {
    // Library peta (MapLibre) memang besar, tapi baru dimuat saat section peta hampir terlihat.
    chunkSizeWarningLimit: 1200,
  },
})
