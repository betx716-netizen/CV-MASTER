import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4174',
    launchOptions: { executablePath: '/usr/bin/google-chrome' },
    headless: true,
  },
  webServer: {
    command: 'npx vite --port 4174 --strictPort',
    url: 'http://localhost:4174/e2e/harness.html',
    reuseExistingServer: true,
  },
})
