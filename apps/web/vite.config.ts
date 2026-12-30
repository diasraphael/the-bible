import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, searchForWorkspaceRoot } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Where the app is served from. `/` locally; the GitHub Pages deploy sets BASE_PATH=/the-bible/
// (a project site lives at diasraphael.github.io/the-bible/).
const base = process.env.BASE_PATH ?? '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  // The hard-words list is a source file kept with the Bible sources, outside the app.
  server: { fs: { allow: [searchForWorkspaceRoot(process.cwd()), '../../data/sources/hard-words.json'] } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // A new version waits until the user chooses to reload (see update-prompt.tsx).
      registerType: 'prompt',
      manifest: {
        name: 'The Holy Bible',
        short_name: 'Holy Bible',
        description: 'Read the Bible offline. Download a translation once, then read without internet.',
        lang: 'en',
        theme_color: '#faf7f0',
        background_color: '#faf7f0',
        display: 'standalone',
        start_url: base,
        scope: base,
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
        navigateFallbackDenylist: [new RegExp(`^${base}bibles/`)],
      },
    }),
  ],
})
