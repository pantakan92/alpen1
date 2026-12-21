import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'
import { DAYS } from './src/data'
import { buildIcs } from './src/lib/ics'

/** Emits /alpen-trip.ics (the base plan with alarms) so phones can add it to their calendar. */
function tripCalendar(): Plugin {
  return {
    name: 'alpen-trip-calendar',
    configureServer(server) {
      server.middlewares.use('/alpen-trip.ics', (_req, res) => {
        res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
        res.end(buildIcs(DAYS))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'alpen-trip.ics', source: buildIcs(DAYS) })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    tripCalendar(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'img/*.webp'],
      manifest: {
        name: 'ALPEN — Your Personal Swiss Guide',
        short_name: 'ALPEN',
        description: 'ไกด์ส่วนตัวทริปสวิส–ฝรั่งเศส 26 ธ.ค. 2026 – 1 ม.ค. 2027',
        lang: 'th',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F8F9F7',
        theme_color: '#163F36',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globIgnores: ['**/*cyrillic*', '**/*greek*', '**/*vietnamese*', '**/*.woff'],
        globPatterns: ['**/*.{js,css,html,png,webp,woff2,svg,ics}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'tiles', expiration: { maxEntries: 3000, maxAgeSeconds: 60 * 60 * 24 * 30 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/,
            handler: 'NetworkFirst',
            options: { cacheName: 'weather', networkTimeoutSeconds: 6, expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 3 } },
          },
        ],
      },
    }),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
})
