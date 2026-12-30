import { test, expect } from './fixtures'

const fake = {
  url: 'https://example.com/',
  title: 'Example Domain',
  description: 'An example page',
  headings: [{ level: 'H1', text: 'Example Domain' }],
  links: [{ text: 'More information', href: 'https://www.iana.org/domains/example' }],
  images: [],
  text: 'This domain is for use in examples.',
  matches: ['Example Domain'],
}

test('scrapes a URL and shows results', async ({ page }, testInfo) => {
  await page.route('**/api/scrape', async (route) => {
    // Obscura 0.3 doesn't expose intercepted POST bodies over CDP (postData is null), so check it on real browsers only.
    if (testInfo.project.name !== 'obscura') {
      expect(route.request().postDataJSON()).toEqual({ url: 'https://example.com', selector: 'h1' })
    }
    await route.fulfill({ json: fake })
  })
  await page.goto('/scraper.html')
  await page.getByLabel('URL').fill('https://example.com')
  await page.getByLabel(/CSS selector/).fill('h1')
  await page.getByRole('button', { name: 'Scrape' }).click()

  const results = page.getByRole('region', { name: 'Results' })
  await expect(results.getByRole('heading', { name: 'Example Domain' })).toBeVisible()
  await expect(results.getByText('Selector matches')).toBeVisible()
  await expect(results.getByRole('link', { name: 'More information' })).toBeVisible()
})

test('shows the API error', async ({ page }) => {
  await page.route('**/api/scrape', (route) => route.fulfill({ status: 400, json: { error: 'Only http and https URLs are allowed' } }))
  await page.goto('/scraper.html')
  await page.getByLabel('URL').fill('https://example.com')
  await page.getByRole('button', { name: 'Scrape' }).click()
  await expect(page.getByRole('alert')).toHaveText('Only http and https URLs are allowed')
})
