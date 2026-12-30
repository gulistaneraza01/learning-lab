import { test as base, type Browser } from '@playwright/test'

// Projects that set `cdpEndpoint` (e.g. Obscura) connect over CDP instead of launching Chromium.
export const test = base.extend<object, { cdpEndpoint: string | undefined }>({
  cdpEndpoint: [undefined, { option: true, scope: 'worker' }],
  browser: [
    async ({ playwright, cdpEndpoint, launchOptions }, use) => {
      const browser: Browser = cdpEndpoint
        ? await playwright.chromium.connectOverCDP(cdpEndpoint)
        : await playwright.chromium.launch(launchOptions)
      await use(browser)
      await browser.close()
    },
    { scope: 'worker' },
  ],
})

export { expect } from '@playwright/test'
