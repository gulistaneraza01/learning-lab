import type { IncomingMessage } from 'node:http'
import type { Plugin } from 'vite'
import { chromium } from '@playwright/test'

const OBSCURA_WS = process.env.OBSCURA_WS ?? 'ws://127.0.0.1:9222'
const NAV_TIMEOUT_MS = 30_000

export type ScrapeResult = {
  url: string
  title: string
  description: string
  headings: { level: string; text: string }[]
  links: { text: string; href: string }[]
  images: string[]
  text: string
  matches: string[] | null
}

export function parseTarget(raw: unknown): URL {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('URL is required')
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    throw new Error('Not a valid URL')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Only http and https URLs are allowed')
  return url
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  let body = ''
  for await (const chunk of req) body += chunk
  return JSON.parse(body || '{}')
}

async function scrape(url: URL, selector: string): Promise<ScrapeResult> {
  const browser = await chromium.connectOverCDP(OBSCURA_WS).catch(() => {
    throw new Error(`Cannot reach Obscura at ${OBSCURA_WS}. Run: obscura serve --port 9222`)
  })
  try {
    const context = browser.contexts()[0] ?? (await browser.newContext())
    const page = await context.newPage()
    await page.goto(url.href, { timeout: NAV_TIMEOUT_MS })
    const data = await page.evaluate((sel) => {
      const clean = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim()
      return {
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
        headings: [...document.querySelectorAll('h1, h2, h3')]
          .map((h) => ({ level: h.tagName, text: clean(h.textContent) }))
          .filter((h) => h.text)
          .slice(0, 50),
        links: [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
          .map((a) => ({ text: clean(a.textContent), href: a.href }))
          .slice(0, 200),
        images: [...document.querySelectorAll<HTMLImageElement>('img[src]')].map((i) => i.src).slice(0, 60),
        text: (() => {
          const body = document.body?.cloneNode(true) as HTMLElement | undefined
          body?.querySelectorAll('script, style, noscript').forEach((n) => n.remove())
          return clean(body?.textContent ?? '').slice(0, 5000)
        })(),
        matches: sel ? [...document.querySelectorAll(sel)].map((e) => clean(e.textContent)).slice(0, 200) : null,
      }
    }, selector)
    await page.close()
    return { url: page.url(), ...data }
  } finally {
    await browser.close() // closes the CDP connection; obscura serve keeps running
  }
}

// ponytail: lives in the Vite dev server, so it only works under `pnpm dev`; move to a real server to deploy it.
export function scrapeApi(): Plugin {
  return {
    name: 'scrape-api',
    configureServer(server) {
      server.middlewares.use('/api/scrape', async (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end(JSON.stringify({ error: 'Use POST' }))
        }
        try {
          const body = await readJson(req)
          const url = parseTarget(body.url)
          const selector = typeof body.selector === 'string' ? body.selector.trim() : ''
          res.end(JSON.stringify(await scrape(url, selector)))
        } catch (err) {
          res.statusCode = 400
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }))
        }
      })
    },
  }
}
