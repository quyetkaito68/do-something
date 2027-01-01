import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

const base = process.env.GITHUB_PAGES === 'true' ? '/do-something/' : '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'DoSomething — Gợi ý việc làm',
        short_name: 'DoSomething',
        description: 'Chọn một việc phù hợp, bắt đầu ngay.',
        theme_color: '#f1f6ff',
        background_color: '#f1f6ff',
        display: 'standalone',
        lang: 'vi',
        start_url: base,
        scope: base,
        icons: [
          { src: `${base}favicon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
