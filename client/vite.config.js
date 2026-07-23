import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': 'http://localhost:5000',
      '/gmail': 'http://localhost:5000',
      '/certificates': 'http://localhost:5000',
      '/linkedin': 'http://localhost:5000',
      '/connections': 'http://localhost:5000'
    }
  }
})
