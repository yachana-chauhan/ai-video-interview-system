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
- **Tab switch detection** — `visibilitychange` events are logged with question index and reported in real time
- **Fullscreen exit detection** — `fullscreenchange` events are logged; candidate is returned to fullscreen automatically
- **Violation counter** — on-screen warning displayed for every violation; violation metadata (type, question index, timestamp) written to both PostgreSQL and MongoDB
- **Activity log** — all events persisted to PostgreSQL (relational) and MongoDB `activity_logs` collection (enriched, document-based)

### Recruiter Portal
- **Dashboard** — live stats: total candidates, completion rate, average score, recommendation breakdown, violation counts (sourced from MongoDB when connected)
- **Real-time alerts** — Socket.io push notifications for violations and status changes while candidates are in-progress
- **Candidates list** — filterable by status and recommendation, with violation counts
- **Candidate detail** — score breakdown with animated gauge charts and radar chart (Recharts), full activity timeline, video playback, and recruiter evaluation panel
- **Recruiter Evaluation** — override AI recommendation and add private notes (stored in localStorage per candidate)

### Backend
- **Express 5 API** — contract-first design via OpenAPI 3.0 spec
- **PostgreSQL + Drizzle ORM** — relational storage for candidates, interviews, activities
- **MongoDB + Mongoose** — document storage for activity logs, interview session documents (question timings, violation arrays)
- **Replit Object Storage** — GCS-backed video storage with presigned URL uploads
- **Socket.io** — real-time events: `violation_alert`, `candidate_status_update`, `activity_update`
- **Mock AI scoring** — Communication, Technical, Confidence, and Overall scores generated on interview completion (replace with real AI in production)

---

## Getting Started

### Prerequisites
- Node.js 24+
- pnpm
- PostgreSQL (provided by Replit)
- MongoDB Atlas (connection string in `MONGODB_URI`)

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string (provisioned by Replit) |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `DEFAULT_OBJECT_STORAGE_BUCKET_ID` | Yes | Replit Object Storage bucket ID |
| `SESSION_SECRET` | Yes | Session signing secret |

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

Regenerates React Query hooks (`lib/api-client-react`) and Zod schemas (`lib/api-zod`).

### Typecheck

```bash
pnpm run typecheck
```

---

## Architecture

```
artifacts/
├── api-server/          Express 5 API, Socket.io, Drizzle ORM, Mongoose, Object Storage
└── interview-app/       React + Vite SPA

lib/
├── db/                  Drizzle schema + client (@workspace/db)
├── api-spec/            OpenAPI 3.0 spec (source of truth)
├── api-client-react/    Generated React Query hooks (Orval)
├── api-zod/             Generated Zod validation schemas (Orval)
└── object-storage-web/  GCS presigned upload helpers
```

### Data Storage Strategy

| Data | Store | Reason |
|------|-------|--------|
| Candidates, interviews | PostgreSQL | Relational — needs joins, foreign keys |
| Proctoring activities | PostgreSQL + MongoDB | PG for joins; MongoDB for enriched documents and analytics |
| Interview sessions | MongoDB | Document-based — per-question timings, violation arrays, flexible schema |
| Video recordings | Replit Object Storage (GCS) | Binary blob, GCS presigned URL flow |

### Key Design Decisions

- **Contract-first API** — OpenAPI spec drives both server validation (Zod schemas from `@workspace/api-zod`) and client data fetching (React Query hooks from `@workspace/api-client-react`). Changing the spec + running `codegen` keeps both in sync.
- **MongoDB is non-blocking** — if `MONGODB_URI` is not set or the connection fails, the API continues with PostgreSQL only. All MongoDB writes are fire-and-forget with caught errors.
- **Socket.io at `/api/socket.io`** — the Socket.io server uses path `/api/socket.io` to route correctly through the shared reverse proxy.
- **Video uploads via presigned URLs** — the browser records with `MediaRecorder`, POSTs to `/api/storage/uploads/request-url` for a GCS signed URL, and PUTs the blob directly to GCS. The object path is stored on the interview record.
- **Candidate auth is a simple base64 token** — suitable for a demo/prototype. Replace with JWT in production.
- **Recruiter auth is client-side only** — email `recruiter@company.com` / password `recruiter123` checked in the browser. Replace with server-side auth in production.
- **AI scores are mock-generated** — random values in the 5.5–9.5 range. Replace `generateAIScores()` in `artifacts/api-server/src/routes/interviews.ts` with a real AI/ML scoring integration.

---

## API Reference

Base URL: `/api`

### PostgreSQL-backed endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/healthz` | Health check |
| POST | `/candidates/register` | Register a new candidate |
| POST | `/candidates/login` | Candidate login |
| GET | `/candidates` | List all candidates (with filters) |
| GET | `/candidates/:id` | Get candidate with interview data |
| GET | `/candidates/:id/activities` | Get candidate activity log (PostgreSQL) |
| POST | `/interviews` | Start an interview |
| GET | `/interviews/:id` | Get interview by ID |
| PATCH | `/interviews/:id` | Update interview (e.g. video URL) |
| POST | `/interviews/:id/complete` | Complete interview + generate AI scores |
| POST | `/activities` | Log a proctoring activity (dual-write PG + MongoDB) |
| GET | `/dashboard/stats` | Dashboard statistics (violation counts from MongoDB) |
| GET | `/dashboard/recent-activity` | Recent activity feed (MongoDB preferred, PG fallback) |
| POST | `/storage/uploads/request-url` | Request a GCS presigned upload URL |
| GET | `/storage/objects/:path` | Stream a stored object |

### MongoDB-backed endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/sessions` | Create/upsert interview session document |
| GET | `/sessions/:interviewId` | Get full session document |
| PATCH | `/sessions/:interviewId` | Update question timings, video path, completion |
| GET | `/sessions/candidate/:candidateId` | All sessions for a candidate |
| GET | `/activity-logs` | Recent activity log from MongoDB |
| GET | `/activity-logs/:candidateId` | Candidate activity log from MongoDB |

### Socket.io Events (path: `/api/socket.io`)

| Event | Direction | Payload |
|-------|-----------|---------|
| `violation_alert` | server → client | `{ candidateId, candidateName, activityType, severity, timestamp, mongoId? }` |
| `candidate_status_update` | server → client | `{ candidateId, status }` |
| `activity_update` | server → client | `{ candidateId }` |

---

## MongoDB Collections

### `activity_logs`
| Field | Type | Notes |
|-------|------|-------|
| candidateId | Number | Indexed |
| candidateName | String | Pre-embedded for fast reads |
| interviewId | Number | null if not in interview |
| activityType | String | Indexed |
| severity | String | |
| details | String | |
| metadata | Mixed | Flexible — e.g. `{ questionIndex: 2 }` |
| timestamp | Date | Indexed |
| pgId | Number | Reference to PostgreSQL `activities.id` |

### `interview_sessions`
| Field | Type | Notes |
|-------|------|-------|
| interviewId | Number | Unique, indexed |
| candidateId | Number | Indexed |
| questions | Array | `{ index, text, startedAt, completedAt, timeUsed, recorded }` |
| totalQuestions | Number | Default 5 |
| completedQuestions | Number | Updated per question |
| videoObjectPath | String | GCS path after upload |
| totalViolations | Number | Incremented on each violation |
| violations | Array | `{ type, questionIndex, timestamp }` |
| deviceInfo | Object | `{ userAgent, platform }` |
| startedAt | Date | |
| completedAt | Date | null until finished |

---

## Database Schema (PostgreSQL)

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

This app is designed to deploy on Replit. Before deploying, ensure the following secrets are set in the Replit Secrets tab:

- `MONGODB_URI` — MongoDB Atlas connection string
- `DATABASE_URL` — provisioned automatically by Replit
- `DEFAULT_OBJECT_STORAGE_BUCKET_ID` — provisioned automatically by Replit Object Storage
- `SESSION_SECRET` — provisioned automatically

Click **Deploy** in the Replit workspace to publish to a `.replit.app` domain.

### Production Checklist
- [ ] Replace mock AI scoring (`generateAIScores` in `interviews.ts`) with real AI/ML integration
- [ ] Replace candidate auth (base64 token) with JWT + server-side session validation
- [ ] Replace recruiter auth (client-side only) with server-side authentication
- [ ] Set `SESSION_SECRET` to a strong random value
- [ ] Configure MongoDB Atlas IP allowlist for the production IP range
