# Promptly

A full-stack Gemini-powered AI chat app — a polished ChatGPT-style clone with streaming responses, multimodal inputs, voice, and full conversation management.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/promptly run dev` — run the React frontend (Vite, port from $PORT)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string; `SESSION_SECRET` — session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS v4 + shadcn/ui, wouter routing
- API: Express 5 with SSE streaming
- DB: PostgreSQL + Drizzle ORM
- AI: Gemini 2.5 Flash via `@workspace/integrations-gemini-ai` (`@google/genai`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- Build: esbuild (ESM bundle for the API server)

## Where things live

- `artifacts/promptly/src/pages/ChatLayout.tsx` — main chat UI (sidebar + streaming)
- `artifacts/promptly/src/pages/SharedView.tsx` — read-only shared conversation view
- `artifacts/promptly/src/components/` — Sidebar, InputBar, MessageBubble, MessageToolbar, etc.
- `artifacts/api-server/src/routes/gemini/` — all Gemini API routes
- `artifacts/api-server/src/routes/gemini/messages.ts` — SSE streaming route
- `lib/db/src/schema/` — conversations.ts, messages.ts (source of truth)
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks

## Architecture decisions

- SSE streaming uses raw `fetch` + `ReadableStream` on the client (not `EventSource`) so we can POST with a body and read chunked responses
- Dark mode is always-on: `dark` class is added to `<html>` in `main.tsx`; CSS variables are split between `:root` (light, unused) and `.dark` (active)
- `@google/genai` must be in `api-server`'s own `dependencies` even though `integrations-gemini-ai` also depends on it — esbuild marks it external but Node needs it at runtime
- Conversations are auto-titled from the first user message using a simple word-frequency approach (no extra AI call needed)
- Share tokens are generated server-side and stored in the `conversations.shareToken` column; shared views are fully read-only

## Product

- Real-time streaming AI chat powered by Gemini 2.5 Flash
- Sidebar with conversation history grouped by date (Today / Yesterday / Last week / etc.)
- Pinning, renaming, and deleting conversations
- Message toolbar: thumbs up/down feedback, regenerate, share, copy
- Public share links for read-only conversation viewing
- Multimodal input: image upload, file upload, camera capture, voice-to-text
- Disclaimer beneath the input bar

## Gotchas

- After adding new packages to `api-server`, always restart the API Server workflow (it rebuilds then starts)
- `@variant dark` and `@custom-variant dark` do NOT work in Tailwind v4 when `.dark` is a plain CSS selector used inside `@layer base` — use CSS variables only
- Google Fonts `@import url(...)` must come BEFORE `@import "tailwindcss"` in index.css
- Do not run `pnpm dev` at the workspace root — use `restart_workflow` instead

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
