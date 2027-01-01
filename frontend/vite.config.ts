import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')
  const backend = { target: env.API_TARGET || 'http://localhost:8000', changeOrigin: false }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      host: env.APP_HOST || 'localhost',
      port: 5173,
      strictPort: true,
      proxy: { '/api': backend, '/sanctum': backend },
    },
  }
})
