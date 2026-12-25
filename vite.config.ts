import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5180 },
  // Reached through a lazy import, so Vite would otherwise discover them late and reload.
  optimizeDeps: { include: ['firebase/app', 'firebase/auth', 'firebase/firestore'] },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
