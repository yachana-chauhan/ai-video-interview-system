import { Router } from "express";
import { db } from "@workspace/db";
import { candidatesTable, interviewsTable, activitiesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";
import { getIO } from "../lib/socket.js";

const router = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "interview_salt").digest("hex");
}

function simpleToken(candidateId: number): string {
  return Buffer.from(`candidate:${candidateId}:${Date.now()}`).toString("base64");
}

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: z.string(),
  password: z.string(),
});

router.post("/candidates/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { name, email, password } = parsed.data;

  const existing = await db.select().from(candidatesTable).where(eq(candidatesTable.email, email)).limit(1);
  if (existing.length > 0) { res.status(409).json({ error: "Email already registered" }); return; }

  const [candidate] = await db.insert(candidatesTable).values({ name, email, passwordHash: hashPassword(password) }).returning();
  const { passwordHash: _h, ...safe } = candidate;
  res.status(201).json({ ...safe, createdAt: safe.createdAt.toISOString(), interviewDate: safe.interviewDate ?? null });
});

router.post("/candidates/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { email, password } = parsed.data;

  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.email, email)).limit(1);
  if (!candidate || candidate.passwordHash !== hashPassword(password)) { res.status(401).json({ error: "Invalid email or password" }); return; }

  const { passwordHash: _h, ...safe } = candidate;
  res.json({
    candidate: { ...safe, createdAt: safe.createdAt.toISOString(), interviewDate: safe.interviewDate ?? null },
    token: simpleToken(candidate.id),
  });
});

router.get("/candidates", async (req, res) => {
  const { search, status, recommendation } = req.query as { search?: string; status?: string; recommendation?: string };

  let candidates = await db.select().from(candidatesTable);
  if (search) {
    const s = search.toLowerCase();
    candidates = candidates.filter((c) => c.name.toLowerCase().includes(s) || c.email.toLowerCase().includes(s));
  }
  if (status) candidates = candidates.filter((c) => c.status === status);

  const results = await Promise.all(candidates.map(async (c) => {
    const [interview] = await db.select().from(interviewsTable).where(eq(interviewsTable.candidateId, c.id)).orderBy(sql`created_at desc`).limit(1);
    const violations = await db.select().from(activitiesTable).where(eq(activitiesTable.candidateId, c.id));
    const violationCount = violations.filter((a) => ["tab_switch", "fullscreen_exit", "camera_disconnect", "mic_disconnect"].includes(a.activityType)).length;
    const { passwordHash: _h, ...safe } = c;
    const result: Record<string, unknown> = { ...safe, createdAt: safe.createdAt.toISOString(), interviewDate: safe.interviewDate ?? null, violationCount };
    if (interview) result.interview = { ...interview, createdAt: interview.createdAt.toISOString(), completedAt: interview.completedAt?.toISOString() ?? null };
    return result;
  }));

  const filtered = recommendation ? results.filter((r) => { const iv = r.interview as { recommendation?: string } | undefined; return iv?.recommendation === recommendation; }) : results;
  res.json(filtered);
});

router.get("/candidates/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, id)).limit(1);
  if (!candidate) { res.status(404).json({ error: "Candidate not found" }); return; }

  const [interview] = await db.select().from(interviewsTable).where(eq(interviewsTable.candidateId, id)).orderBy(sql`created_at desc`).limit(1);
  const violations = await db.select().from(activitiesTable).where(eq(activitiesTable.candidateId, id));
  const violationCount = violations.filter((a) => ["tab_switch", "fullscreen_exit", "camera_disconnect", "mic_disconnect"].includes(a.activityType)).length;
  const { passwordHash: _h, ...safe } = candidate;

  res.json({
    ...safe, createdAt: safe.createdAt.toISOString(), interviewDate: safe.interviewDate ?? null, violationCount,
    interview: interview ? { ...interview, createdAt: interview.createdAt.toISOString(), completedAt: interview.completedAt?.toISOString() ?? null } : null,
  });
});

router.get("/candidates/:id/activities", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const activities = await db.select().from(activitiesTable).where(eq(activitiesTable.candidateId, id)).orderBy(sql`timestamp asc`);
  res.json(activities.map((a) => ({ ...a, timestamp: a.timestamp.toISOString() })));
});

export default router;
