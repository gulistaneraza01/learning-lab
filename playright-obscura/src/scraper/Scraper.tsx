import { useState, type FormEvent, type ReactNode } from 'react'
import type { ScrapeResult } from '../../server/scrape-api.ts'

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'done'; data: ScrapeResult }

const input =
  'w-full border-2 border-stone-900 bg-white px-3 py-2 font-mono text-sm focus:outline-none focus:ring-4 focus:ring-amber-300'

export default function Scraper() {
  const [url, setUrl] = useState('')
  const [selector, setSelector] = useState('')
  const [state, setState] = useState<State>({ status: 'idle' })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState({ status: 'loading' })
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, selector }),
      })
      const body = await res.json()
      setState(res.ok ? { status: 'done', data: body } : { status: 'error', message: body.error ?? 'Scrape failed' })
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Network error' })
    }
  }

  function download(data: ScrapeResult) {
    const href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href, download: `${new URL(data.url).hostname}.json` })
    a.click()
    URL.revokeObjectURL(href)
  }

  return (
    <main className="min-h-screen bg-amber-50 px-6 py-12 font-serif text-stone-900">
      <div className="mx-auto max-w-4xl">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-amber-700">Powered by Obscura</p>
        <h1 className="mt-1 text-5xl font-black tracking-tight">Scraper</h1>

        <form onSubmit={submit} className="mt-8 grid gap-3 border-2 border-stone-900 bg-white p-5 shadow-[6px_6px_0_#1c1917]">
          <label className="grid gap-1 text-sm font-bold">
            URL
            <input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://quotes.toscrape.com/js/" className={input} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            CSS selector <span className="font-normal text-stone-500">(optional — extract matching elements)</span>
            <input value={selector} onChange={(e) => setSelector(e.target.value)} placeholder=".quote .text" className={input} />
          </label>
          <button
            disabled={state.status === 'loading'}
            className="justify-self-start border-2 border-stone-900 bg-stone-900 px-5 py-2 font-bold text-amber-50 shadow-[4px_4px_0_#d97706] active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-60"
          >
            {state.status === 'loading' ? 'Scraping…' : 'Scrape'}
          </button>
        </form>

        {state.status === 'error' && (
          <p role="alert" className="mt-6 border-2 border-red-700 bg-red-50 px-4 py-3 font-mono text-sm text-red-800">
            {state.message}
          </p>
        )}

        {state.status === 'done' && <Results data={state.data} onDownload={() => download(state.data)} />}
      </div>
    </main>
  )
}

function Results({ data, onDownload }: { data: ScrapeResult; onDownload: () => void }) {
  return (
    <section aria-label="Results" className="mt-10 space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-stone-900 pb-4">
        <div className="min-w-0">
          <h2 className="text-3xl font-black">{data.title || '(no title)'}</h2>
          <p className="truncate font-mono text-xs text-stone-500">{data.url}</p>
          {data.description && <p className="mt-2 text-stone-700">{data.description}</p>}
        </div>
        <button onClick={onDownload} className="border-2 border-stone-900 px-4 py-2 font-bold hover:bg-amber-200">
          Download JSON
        </button>
      </header>

      {data.matches && (
        <Block title="Selector matches" count={data.matches.length}>
          <ol className="list-decimal space-y-1 pl-6">
            {data.matches.map((m, i) => <li key={i}>{m || <em className="text-stone-400">(empty)</em>}</li>)}
          </ol>
        </Block>
      )}

      <Block title="Headings" count={data.headings.length}>
        <ul className="space-y-1">
          {data.headings.map((h, i) => (
            <li key={i}><span className="mr-2 font-mono text-xs text-amber-700">{h.level}</span>{h.text}</li>
          ))}
        </ul>
      </Block>

      <Block title="Links" count={data.links.length}>
        <ul className="max-h-80 space-y-1 overflow-auto font-mono text-sm">
          {data.links.map((l, i) => (
            <li key={i} className="truncate">
              <a href={l.href} target="_blank" rel="noreferrer" className="underline decoration-amber-500 hover:text-amber-700">
                {l.text || l.href}
              </a>
            </li>
          ))}
        </ul>
      </Block>

      {data.images.length > 0 && (
        <Block title="Images" count={data.images.length}>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {data.images.map((src, i) => (
              <img key={i} src={src} alt="" loading="lazy" className="aspect-square w-full border border-stone-300 object-cover" />
            ))}
          </div>
        </Block>
      )}

      <Block title="Text" count={data.text.length}>
        <p className="max-h-80 overflow-auto whitespace-pre-wrap text-sm leading-relaxed text-stone-700">{data.text}</p>
      </Block>
    </section>
  )
}

function Block({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <details open className="border-2 border-stone-900 bg-white">
      <summary className="cursor-pointer select-none px-4 py-2 font-bold hover:bg-amber-100">
        {title} <span className="font-mono text-xs text-stone-500">({count})</span>
      </summary>
      <div className="border-t-2 border-stone-900 p-4">{children}</div>
    </details>
  )
}
