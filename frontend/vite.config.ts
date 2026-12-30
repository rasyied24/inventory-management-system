import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = {
  target: 'http://inventory-management.test:8080',
  changeOrigin: false,
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: 'inventory-management.test',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': backend,
      '/sanctum': backend,
    },
  },
})