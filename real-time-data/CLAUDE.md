# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo Overview

Turborepo monorepo ("real-time-data"): an Express 5 API with Prisma 7 (`apps/server`) and a React 19 + Vite 8 + Tailwind v4 SPA (`apps/client`), plus a stub component library (`packages/ui`). Bun is the package manager and runtime (see root `package.json` `devEngines`; Node >= 24).

`README.md` is stale create-turbo boilerplate — it describes `web`/`docs` Next.js apps that do not exist. Do not follow it for current structure.

`apps/server/CLAUDE.md` is a Bun-starter ruleset ("don't use express/vite"). Treat it as historical: the project deliberately uses Express + Vite today, but its tooling preferences apply — `bun`/`bunx` instead of `node`/`npx`/`npm`, and `bun test` if a test framework is ever added (there is none).

## Commands

Run from the repo root unless noted.

```bash
bun install                 # install workspaces
bun run dev                 # turbo: dev both apps (client :5173, server :3000)
bun run build               # turbo run build (client builds via tsc -b && vite build; server has no build)
bun run lint                # turbo run lint → client oxlint, @repo/ui eslint only (server has none)
bun run check-types         # @repo/ui only; client type-checks inside bun run build
bun run format              # prettier over ts/tsx/md
bunx turbo <task> --filter=server   # scope a turbo task to one workspace
```

Prisma (from `apps/server`, always with `bun --bun` per `prisma7.config.ts`):

```bash
bun --bun run prisma migrate dev     # create/apply migrations
bun --bun run prisma generate        # regenerate client into apps/server/generated/prisma (committed — never hand-edit)
```

There is no test suite. Server type-check: `bunx tsc --noEmit` from `apps/server` (no turbo script covers it). Verify changes by running both dev servers and exercising the API (see contract below).

## Architecture

Data flow: `apps/client` → Vite dev proxy (`/api` → `http://localhost:3000` with `ws: true`, configured in `apps/client/vite.config.ts`) → Express (`apps/server/index.ts`) + socket.io server on the same HTTP server → Prisma → Postgres (Neon; `DATABASE_URL` in `apps/server/.env`, loaded via `src/utils/envornomentvar.ts`). Server CORS and WebSocket `Origin` are both hard-locked to `http://localhost:5173`.

**Todo API** (`apps/server/src/routes/todo.routes.ts` → `src/controller/todo.controller.ts`):

- `GET /api/todos` — list, newest first.
- socket.io at path `/api/socket.io/` (`socket.io` package, attached in `attachTodoSocket` from `index.ts`). Event `todos` carries the full list: sent to each client on connect, and broadcast to all clients after every successful create/update/delete. Messages are server → client only; mutations still go over HTTP. `allowRequest` refuses any handshake whose Origin is present and not `http://localhost:5173` (same-origin requests through the Vite proxy send no Origin).
- `GET /api/todos/longpoll?since=<ISO timestamp>` — legacy long-poll endpoint. The client no longer uses it. No `since` → returns immediately. With `since` → polls every 2s (max 25s), returns the full list as soon as any row has `updatedAt > since`, otherwise `304`. Route order matters: `/longpoll` must stay registered before `/:id`.
- `POST /api/todos` `{title}`; `PUT /api/todos/:id` `{title?, completed?}` (Prisma skips `undefined` fields); `DELETE /api/todos/:id`.
- Errors are `{ message: string }`; success responses are bare model JSON (no envelope).
- Express 5 types `req.params`/query loosely (`string | string[]`) — controllers cast (`req.params.id as string`); keep that pattern rather than re-typing handlers.

**Client** (`apps/client/src/App.tsx`, single component): connects with `socket.io-client` (`path: /api/socket.io/`) and listens for `todos`, which replaces the list. Mutations update local state from the HTTP response; the socket picks up other clients' changes. On `disconnect`/`connect_error` it shows an error; socket.io reconnects on its own and the server re-sends the list.

**Data model** (`apps/server/prisma/schema.prisma`): `Todo { id uuid, title, completed Boolean @default(false), createdAt, updatedAt @updatedAt }`. `updatedAt` is still stamped by Prisma; the legacy long-poll cursor relied on it — preserve `@updatedAt` semantics.

Layout: `src/routes` → `src/controller` → `src/lib/prisma.ts` (pg driver adapter). `packages/ui` exports per-file (`@repo/ui/button` etc.), consumed by neither app yet; shared configs in `packages/eslint-config` and `packages/typescript-config`.

## Turborepo

Root `AGENTS.md` is managed by the `turbo` CLI (auto-rewritten) — keep it committed. Before changing `turbo.json` or workspace task config, resolve the installed `turbo` package and read its bundled `docs/` (training-data recall is unreliable for task/`inputs` semantics).
