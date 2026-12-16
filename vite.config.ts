import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // Les tests e2e/ tournent avec Playwright (npm run e2e), pas avec Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
