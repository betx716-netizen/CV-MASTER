import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // mammoth : version navigateur (arrayBuffer), la même que celle du bundle de l'appli.
    alias: { mammoth: 'mammoth/mammoth.browser.js' },
    // Les tests e2e/ tournent avec Playwright (npm run e2e), pas avec Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
