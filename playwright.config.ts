import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4174',
    launchOptions: { executablePath: '/usr/bin/google-chrome' },
    headless: true,
  },
  webServer: [
    {
      // Serveur de développement : pages de test d'impression (e2e/harness.html).
      command: 'npx vite --port 4174 --strictPort',
      url: 'http://localhost:4174/e2e/harness.html',
      reuseExistingServer: true,
    },
    {
      // Version de production (PWA, service worker) : hors ligne et performance (port 4175, voir e2e/prod.ts).
      command: 'npm run build && npx vite preview --port 4175 --strictPort',
      url: 'http://localhost:4175/',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
