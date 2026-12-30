import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { scrapeApi } from './server/scrape-api.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), scrapeApi()],
})
