import { defineConfig, devices } from '@playwright/test'

const BASE_URL = 'http://localhost:5173'
const OBSCURA_PORT = 9223 // own port: 9222 is the scraper's Obscura (no private-network access)

export default defineConfig<{ cdpEndpoint?: string }>({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI, // a stray test.only fails CI instead of silently skipping tests
  use: { baseURL: BASE_URL },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'obscura', use: { cdpEndpoint: `ws://127.0.0.1:${OBSCURA_PORT}` } },
  ],
  webServer: [
    {
      command: 'pnpm dev --port 5173 --strictPort',
      url: BASE_URL,
      reuseExistingServer: !process.env.CI,
    },
    {
      // --allow-private-network: Obscura blocks loopback by default.
      command: `obscura serve --port ${OBSCURA_PORT} --allow-private-network`,
      port: OBSCURA_PORT,
      reuseExistingServer: !process.env.CI,
    },
  ],
})
