/* Group members: <MEMBERS> */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Requests to /api/* are forwarded to the FastAPI backend.
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
