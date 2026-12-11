import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { io } from 'socket.io-client'

const API = '/api/todos'
const SOCKET_PATH = '/api/socket.io/'

type Todo = {
  id: string
  title: string
  completed: boolean
  createdAt: string
  updatedAt: string
}

async function unwrap<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null
    throw new Error(body?.message ?? `Request failed (${res.status})`)
  }
  return res.json() as Promise<T>
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [title, setTitle] = useState('')
  const [isListLoading, setIsListLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // socket.io reconnects by itself and the server re-sends the list on each connect
    const socket = io({ path: SOCKET_PATH })
    socket.on('todos', (list: Todo[]) => {
      setTodos(list)
      setError('')
      setIsListLoading(false)
    })
    const showOutage = () => setError('Connection lost — retrying…')
    socket.on('disconnect', showOutage)
    socket.on('connect_error', showOutage)
    return () => {
      socket.close()
    }
  }, [])

  async function run(action: () => Promise<void>) {
    setIsBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsBusy(false)
    }
  }

  function addTodo(event: FormEvent) {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    void run(async () => {
      const created = await unwrap<Todo>(
        await fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: trimmed }),
        }),
      )
      setTodos((prev) => [created, ...prev])
      setTitle('')
    })
  }

  function toggleTodo(todo: Todo) {
    void run(async () => {
      const updated = await unwrap<Todo>(
        await fetch(`${API}/${todo.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: todo.title, completed: !todo.completed }),
        }),
      )
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    })
  }

  function deleteTodo(todo: Todo) {
    void run(async () => {
      await fetch(`${API}/${todo.id}`, { method: 'DELETE' })
      setTodos((prev) => prev.filter((t) => t.id !== todo.id))
    })
  }

  const remaining = todos.filter((t) => !t.completed).length

  return (
    <main className="min-h-screen bg-stone-100 px-4 py-16 text-stone-900">
      <div className="mx-auto w-full max-w-lg">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Todos</h1>
          <p className="mt-1 text-sm text-stone-500">
            {isListLoading ? 'Loading…' : `${remaining} of ${todos.length} remaining`}
          </p>
        </header>

        <form
          onSubmit={addTodo}
          className="mb-6 flex gap-2 rounded-xl bg-white p-2 shadow-sm ring-1 ring-stone-200"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs doing?"
            aria-label="New todo title"
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-stone-400"
          />
          <button
            type="submit"
            disabled={isBusy || !title.trim()}
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add
          </button>
        </form>

        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </p>
        )}

        <ul className="space-y-2">
          {todos.map((todo) => (
            <li
              key={todo.id}
              className="group flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-stone-200"
            >
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleTodo(todo)}
                aria-label={`Mark "${todo.title}" ${todo.completed ? 'incomplete' : 'complete'}`}
                className="size-4.5 shrink-0 accent-stone-900"
              />
              <span
                className={`flex-1 text-sm ${
                  todo.completed ? 'text-stone-400 line-through' : 'text-stone-800'
                }`}
              >
                {todo.title}
              </span>
              <button
                type="button"
                onClick={() => deleteTodo(todo)}
                aria-label={`Delete "${todo.title}"`}
                className="text-sm text-stone-300 transition-colors hover:text-red-600 group-hover:text-stone-400"
              >
                Delete
              </button>
            </li>
          ))}
          {!isListLoading && todos.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-400">
              Nothing here yet.
            </li>
          )}
        </ul>
      </div>
    </main>
  )
}
