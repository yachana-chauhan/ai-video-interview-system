# InterviewAI

AI-powered video interview platform for structured candidate evaluation with real-time proctoring and automated scoring.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `MONGODB_URI` — MongoDB Atlas connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, path `/api`)
- Frontend: React + Vite (port auto-assigned, path `/`)
- DB: PostgreSQL + Drizzle ORM, MongoDB + Mongoose
- Validation: Zod, `drizzle-zod`
- Real-time: Socket.io
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## MongoDB collections
- `activity_logs` — proctoring events, dual-written from activities route, enriched with candidateName + metadata
- `interview_sessions` — per-interview document: question timings, violations array, video path, device info

## Where things live

- `artifacts/interview-app/src/pages/` — all frontend pages (landing, register, login, hardware-check, interview, complete, recruiter/*)
- `artifacts/interview-app/src/context/auth.tsx` — candidate auth context
- `artifacts/interview-app/src/App.tsx` — router (wouter)
- `artifacts/api-server/src/routes/` — Express route handlers (sessions.ts = MongoDB session + activity-log routes)
- `artifacts/api-server/src/models/` — Mongoose models (ActivityLog, InterviewSession)
- `artifacts/api-server/src/lib/mongo.ts` — Mongoose connection singleton
- `artifacts/api-server/src/lib/socket.ts` — Socket.io singleton
- `lib/db/src/schema/` — Drizzle schema (candidates, interviews, activities)
- `lib/api-spec/openapi.yaml` — OpenAPI 3.0 spec (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas

## Architecture decisions

- Contract-first: OpenAPI spec drives Zod validation on the server and React Query hooks on the client.
- Candidate auth is a simple base64 token stored in localStorage (suitable for demo/prototype).
- Recruiter auth is client-side only: `recruiter@company.com` / `recruiter123`, stored in localStorage.
- AI scores are mock-generated server-side (random values in 5.5–8.5 range) — replace with real AI scoring in production.
- MongoDB integration is non-blocking — if MONGODB_URI missing or connection fails, API continues with PostgreSQL only.
- Activities are dual-written: PostgreSQL (source of truth for joins) + MongoDB (enriched documents for analytics/recent-feed).
- Socket.io is mounted on the same HTTP server as Express; clients connect to `/api/socket.io`.

## Product

- **Candidates**: Register → camera/mic hardware check → fullscreen interview with 5 structured questions → view results
- **Proctoring**: Detects tab switches and fullscreen exits; logs violations as activities in real time
- **Recruiter dashboard**: Live view of active candidates, violation alerts via Socket.io, filterable candidate list
- **AI scoring**: Communication, Technical, and Confidence scores with radar chart visualization on candidate detail page

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Socket.io client must connect to `/api/socket.io` (not root `/socket.io`) because the API server is mounted at `/api`
- Zod imports must use `"zod"` not `"zod/v4"` in the api-server package
- Run `pnpm run typecheck:libs` after DB schema changes before typechecking artifacts

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
