import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Requests to /api/* are forwarded to the FastAPI backend.
      '/api': 'http://localhost:8000',
    },
  },
})
