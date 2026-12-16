import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { configDefaults, defineConfig } from 'vitest/config'

// Appels serveur (Supabase : auth, base, fonction IA) : jamais mis en cache.
const isApiCall = ({ url }: { url: URL }) => /\/(functions|rest|auth)\/v1\//.test(url.pathname)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        id: '/',
        name: 'Magic CV Pro',
        short_name: 'Magic CV Pro',
        description: 'Créez un CV professionnel compatible ATS en quelques minutes, même hors connexion.',
        lang: 'fr',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        theme_color: '#050505',
        background_color: '#050505',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Précache : coque de l'appli (page, script d'entrée, CSS, icônes ; l'appli n'embarque aucune police web, elle utilise celles du système). Les bibliothèques lourdes
        // (pdf.js, mammoth, son worker, Supabase) sont des chunks « chunk-* » mis en cache à la première utilisation.
        globPatterns: ['index.html', 'assets/app-*.js', 'assets/*.css', 'icons/*.png', 'favicon.svg'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/\/(functions|rest|auth)\/v1\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          { urlPattern: isApiCall, handler: 'NetworkOnly' },
          {
            urlPattern: ({ url, sameOrigin }: { url: URL; sameOrigin: boolean }) => sameOrigin && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: { cacheName: 'lazy-assets', cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 700, // pdf.js (≈500 Ko) est un chunk à la demande, hors du bundle initial
    rollupOptions: {
      output: {
        // Noms stables par rôle : « app-* » = bundle initial (précaché), « chunk-* » = chargé à la demande.
        entryFileNames: 'assets/app-[hash].js',
        chunkFileNames: 'assets/chunk-[name]-[hash].js',
      },
    },
  },
  test: {
    // mammoth : version navigateur (arrayBuffer), la même que celle du bundle de l'appli.
    alias: { mammoth: 'mammoth/mammoth.browser.js' },
    // Les tests e2e/ tournent avec Playwright (npm run e2e), pas avec Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
