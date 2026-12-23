import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // A new version waits until the user chooses to reload (see update-prompt.tsx).
      registerType: 'prompt',
      manifest: {
        name: 'The Bible',
        short_name: 'Bible',
        description: 'Read the Bible offline. Download a translation once, then read without internet.',
        lang: 'en',
        theme_color: '#faf7f0',
        background_color: '#faf7f0',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The app shell: code, styles, fonts, icons. Precached so a reload works offline.
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,ico}'],
        // Bible files are downloaded on demand into IndexedDB, so the service worker must not
        // precache them (about 10 MB), nor answer their requests with the app page.
        globIgnores: ['bibles/**'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/bibles\//],
      },
    }),
  ],
})
