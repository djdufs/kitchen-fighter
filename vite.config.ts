import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages 배포 시에는 GITHUB_PAGES=1 로 빌드한다 (base: /kitchen-fighter/)
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/kitchen-fighter/' : './',
  plugins: [react(), tailwindcss()],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
})
