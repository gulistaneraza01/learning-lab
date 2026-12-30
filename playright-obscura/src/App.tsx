import { useState, type FormEvent } from 'react'

type Todo = { id: number; text: string; done: boolean }

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [text, setText] = useState('')

  function add(e: FormEvent) {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setTodos([...todos, { id: Date.now(), text: t, done: false }])
    setText('')
  }

  const toggle = (id: number) =>
    setTodos(todos.map((x) => (x.id === id ? { ...x, done: !x.done } : x)))
  const remove = (id: number) => setTodos(todos.filter((x) => x.id !== id))
  const left = todos.filter((x) => !x.done).length

  return (
    <main className="min-h-screen bg-amber-50 px-6 py-16 font-serif text-stone-900">
      <section className="mx-auto max-w-md">
        <h1 className="text-5xl font-black tracking-tight">Todos</h1>
        <p className="mt-2 text-sm text-stone-600" data-testid="count">
          {left} left
        </p>

        <form onSubmit={add} className="mt-8 flex gap-2">
          <label htmlFor="new-todo" className="sr-only">New todo</label>
          <input
            id="new-todo"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What needs doing?"
            className="flex-1 border-2 border-stone-900 bg-white px-3 py-2 focus:outline-none focus:ring-4 focus:ring-amber-300"
          />
          <button className="border-2 border-stone-900 bg-stone-900 px-4 py-2 font-bold text-amber-50 shadow-[4px_4px_0_#d97706] active:translate-x-1 active:translate-y-1 active:shadow-none">
            Add
          </button>
        </form>

        <ul className="mt-6 space-y-2">
          {todos.map((t) => (
            <li key={t.id} className="flex items-center gap-3 border-2 border-stone-900 bg-white px-3 py-2">
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => toggle(t.id)}
                aria-label={`Toggle ${t.text}`}
                className="size-5 accent-amber-600"
              />
              <span className={`flex-1 ${t.done ? 'text-stone-400 line-through' : ''}`}>{t.text}</span>
              <button onClick={() => remove(t.id)} aria-label={`Delete ${t.text}`} className="px-2 font-bold hover:text-red-600">
                ×
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
