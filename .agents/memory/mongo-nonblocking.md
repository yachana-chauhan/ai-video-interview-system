---
name: MongoDB non-blocking pattern
description: MongoDB writes must be fire-and-forget; PostgreSQL is the source of truth for all relational data.
---

MongoDB writes must never block the HTTP response. Pattern used throughout api-server:

1. Write to PostgreSQL first — return the PG result in the response regardless of MongoDB.
2. Wrap all MongoDB operations in `try/catch`; log failures at warn level, never throw.
3. Check `isMongoConnected()` before every Mongo operation — if false, skip silently.
4. `connectMongo()` is called at startup; on failure it logs and continues (no crash).

**Why:** MongoDB Atlas is an external dependency; if it goes down the candidate interview must still work. PostgreSQL is the authoritative store for candidates/interviews/activities. MongoDB is the enrichment/analytics layer.

**How to apply:** Any new MongoDB write in a route handler should follow: PG write → res.json() → then Mongo write in background (or before res.json() with try/catch that never re-throws).
