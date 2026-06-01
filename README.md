# InterviewAI

An AI-powered video interview platform for structured, automated candidate evaluation with real-time proctoring and recruiter monitoring.

---

## Features

### Candidate Experience
- **Registration & Login** — candidates create an account and sign in before their interview
- **Hardware Check** — live camera preview and real-time microphone level meter (Web Audio API) to verify devices before starting
- **Interview Instructions** — explains fullscreen requirement, proctoring rules, and time limits
- **Fullscreen Video Interview** — 5 structured questions, 90 seconds each, with a live countdown timer and per-question recording via MediaRecorder API
- **Video Upload** — full session recording is uploaded to Replit Object Storage (GCS) on completion
- **Results Page** — shows AI-generated scores after the interview completes

### Proctoring
- **Tab switch detection** — `visibilitychange` events are logged and reported in real time
- **Fullscreen exit detection** — `fullscreenchange` events are logged and the candidate is returned to fullscreen automatically
- **Violation counter** — on-screen warning displayed for every violation
- **Activity log** — all events persisted to PostgreSQL with type, severity, and details

### Recruiter Portal
- **Dashboard** — live stats: total candidates, completion rate, average score, recommendation breakdown, violation counts
- **Real-time alerts** — Socket.io push notifications for violations and status changes while candidates are in-progress
- **Candidates list** — filterable by status and recommendation, with violation counts
- **Candidate detail** — score breakdown with animated gauge charts and radar chart (Recharts), full activity timeline, video playback, and recruiter evaluation panel
- **Recruiter Evaluation** — override AI recommendation and add private notes (stored in localStorage per candidate)

### Backend
- **Express 5 API** — contract-first design via OpenAPI 3.1 spec
- **PostgreSQL + Drizzle ORM** — structured storage for candidates, interviews, activities
- **Replit Object Storage** — GCS-backed video storage with presigned URL uploads
- **Socket.io** — real-time events: `violation_alert`, `candidate_status_update`, `activity_update`
- **Mock AI scoring** — Communication, Technical, Confidence, and Overall scores generated on interview completion (replace with real AI in production)

---

## Getting Started

### Prerequisites
- Node.js 24+
- pnpm
- PostgreSQL (provided by Replit)

### Development

```bash
# Install dependencies
pnpm install

# Push DB schema (first time or after schema changes)
pnpm --filter @workspace/db run push

# Start API server (port assigned by workflow, path /api)
pnpm --filter @workspace/api-server run dev

# Start frontend (port assigned by workflow, path /)
pnpm --filter @workspace/interview-app run dev
```

### Codegen (after OpenAPI spec changes)

```bash
pnpm --filter @workspace/api-spec run codegen
```

This regenerates React Query hooks (`lib/api-client-react`) and Zod schemas (`lib/api-zod`).

### Typecheck

```bash
pnpm run typecheck
```

---

## Architecture

```
artifacts/
├── api-server/          Express 5 API, Socket.io, Drizzle ORM, Object Storage
└── interview-app/       React + Vite SPA

lib/
├── db/                  Drizzle schema + client (@workspace/db)
├── api-spec/            OpenAPI 3.1 spec (source of truth)
├── api-client-react/    Generated React Query hooks (Orval)
├── api-zod/             Generated Zod validation schemas (Orval)
└── object-storage-web/  GCS presigned upload helpers
```

### Key Design Decisions

- **Contract-first API** — OpenAPI spec drives both server validation (Zod schemas from `@workspace/api-zod`) and client data fetching (React Query hooks from `@workspace/api-client-react`). Changing the spec + running `codegen` keeps both in sync.
- **Socket.io at `/api/socket.io`** — the Socket.io server is initialized on the raw HTTP server with path `/api/socket.io` to work through the shared reverse proxy that routes `/api` to the API server.
- **Video uploads via presigned URLs** — the browser records with `MediaRecorder`, then POSTs to `/api/storage/uploads/request-url` for a GCS signed URL and PUTs the blob directly to GCS. The object path is stored on the interview record.
- **Candidate auth is a simple base64 token** — suitable for a demo/prototype. Replace with JWT in production.
- **Recruiter auth is client-side only** — email `recruiter@company.com` / password `recruiter123` checked in the browser. Replace with server-side auth in production.
- **AI scores are mock-generated** — random values in the 5.5–9.5 range. Replace the `generateAIScores` function in `artifacts/api-server/src/routes/interviews.ts` with a real AI/ML scoring integration.

---

## API Reference

Base URL: `/api`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/healthz` | Health check |
| POST | `/candidates/register` | Register a new candidate |
| POST | `/candidates/login` | Candidate login |
| GET | `/candidates` | List all candidates (with filters) |
| GET | `/candidates/:id` | Get candidate with interview data |
| GET | `/candidates/:id/activities` | Get candidate activity log |
| POST | `/interviews` | Start an interview |
| GET | `/interviews/:id` | Get interview by ID |
| PATCH | `/interviews/:id` | Update interview (e.g. video URL) |
| POST | `/interviews/:id/complete` | Complete interview + generate AI scores |
| POST | `/activities` | Log a proctoring activity |
| GET | `/dashboard/stats` | Dashboard statistics |
| GET | `/dashboard/recent-activity` | Recent activity feed |
| POST | `/storage/uploads/request-url` | Request a GCS presigned upload URL |
| GET | `/storage/objects/:path` | Stream a stored object |

### Socket.io Events (path: `/api/socket.io`)

| Event | Direction | Payload |
|-------|-----------|---------|
| `violation_alert` | server → client | `{ candidateId, candidateName, activityType, severity, timestamp }` |
| `candidate_status_update` | server → client | `{ candidateId, status }` |
| `activity_update` | server → client | `{ candidateId }` |

---

## Database Schema

### `candidates`
| Column | Type | Notes |
|--------|------|-------|
| id | serial PK | |
| name | text | |
| email | text | unique |
| password_hash | text | SHA-256 + static salt |
| status | text | `pending`, `in_progress`, `completed` |
| interview_date | text | ISO timestamp |
| created_at | timestamp | |

### `interviews`
| Column | Type | Notes |
|--------|------|-------|
| id | serial PK | |
| candidate_id | integer FK | |
| status | text | `in_progress`, `completed` |
| video_url | text | GCS object path |
| transcript | text | |
| communication_score | real | 0–10 |
| technical_score | real | 0–10 |
| confidence_score | real | 0–10 |
| overall_score | real | 0–10 |
| recommendation | text | `Strong Yes`, `Consider`, `No` |
| completed_at | timestamp | |
| created_at | timestamp | |

### `activities`
| Column | Type | Notes |
|--------|------|-------|
| id | serial PK | |
| candidate_id | integer FK | |
| activity_type | text | `interview_started`, `tab_switch`, `fullscreen_exit`, `camera_disconnect`, `mic_disconnect`, `interview_completed` |
| severity | text | `info`, `warning`, `critical` |
| details | text | |
| timestamp | timestamp | |

---

## Demo Credentials

**Recruiter portal:** `recruiter@company.com` / `recruiter123`

**Sample candidates** (pre-seeded):
| Name | Email | Password | Recommendation |
|------|-------|----------|----------------|
| Alex Chen | alex.chen@example.com | password123 | Strong Yes (8.3) |
| Sarah Kim | sarah.kim@example.com | password123 | Consider (7.7) |
| Marcus Johnson | marcus.j@example.com | password123 | No (6.1) |
| Priya Patel | priya.patel@example.com | password123 | Strong Yes (8.9) |

---

## Deployment

This app is designed to deploy on Replit. All environment variables (`DATABASE_URL`, `DEFAULT_OBJECT_STORAGE_BUCKET_ID`, `SESSION_SECRET`) are provisioned automatically.

Click **Deploy** in the Replit workspace to publish to a `.replit.app` domain.
