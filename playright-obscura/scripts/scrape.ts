// Scrape all quotes from quotes.toscrape.com/js (a JS-rendered practice site) using Obscura.
// Run first:  obscura serve --port 9222
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const OBSCURA_WS = process.env.OBSCURA_WS ?? 'ws://127.0.0.1:9222'
const START_URL = 'https://quotes.toscrape.com/js/'
const DELAY_MS = 1000 // be polite to the server

type Quote = { text: string; author: string; tags: string[] }

const browser = await chromium.connectOverCDP(OBSCURA_WS)
const page = await (browser.contexts()[0] ?? (await browser.newContext())).newPage()
const quotes: Quote[] = []

let url: string | null = START_URL
while (url) {
  await page.goto(url)
  const pageQuotes: Quote[] = await page.locator('.quote').evaluateAll((els) =>
    els.map((el) => ({
      text: el.querySelector('.text')?.textContent ?? '',
      author: el.querySelector('.author')?.textContent ?? '',
      tags: [...el.querySelectorAll('.tag')].map((t) => t.textContent ?? ''),
    })),
  )
  quotes.push(...pageQuotes)
  console.log(`${url} → ${pageQuotes.length} quotes`)

  const next = await page.locator('li.next a').getAttribute('href').catch(() => null)
  url = next ? new URL(next, url).href : null
  if (url) await new Promise((r) => setTimeout(r, DELAY_MS))
}

await writeFile('quotes.json', JSON.stringify(quotes, null, 2))
console.log(`Saved ${quotes.length} quotes to quotes.json`)
await browser.close()
