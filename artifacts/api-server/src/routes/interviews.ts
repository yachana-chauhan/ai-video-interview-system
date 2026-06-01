import { Router } from "express";
import { db } from "@workspace/db";
import { interviewsTable, candidatesTable, activitiesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getIO } from "../lib/socket.js";

const router = Router();

function generateAIScores() {
  const comm = Math.round((Math.random() * 3 + 5.5) * 10) / 10;
  const tech = Math.round((Math.random() * 3 + 5.5) * 10) / 10;
  const conf = Math.round((Math.random() * 3 + 5.5) * 10) / 10;
  const overall = Math.round(((comm + tech + conf) / 3) * 10) / 10;
  const recommendation = overall >= 8 ? "Strong Yes" : overall >= 6.5 ? "Consider" : "No";
  return { communicationScore: comm, technicalScore: tech, confidenceScore: conf, overallScore: overall, recommendation };
}

const createSchema = z.object({ candidateId: z.number() });
const updateSchema = z.object({ videoUrl: z.string().optional(), transcript: z.string().optional(), status: z.string().optional() });

router.post("/interviews", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { candidateId } = parsed.data;

  const [interview] = await db.insert(interviewsTable).values({ candidateId, status: "in_progress" }).returning();
  await db.update(candidatesTable).set({ status: "in_progress", interviewDate: new Date().toISOString() }).where(eq(candidatesTable.id, candidateId));

  try { const io = getIO(); io.emit("candidate_status_update", { candidateId, status: "in_progress" }); } catch {}

  res.status(201).json({ ...interview, createdAt: interview.createdAt.toISOString(), completedAt: interview.completedAt?.toISOString() ?? null });
});

router.get("/interviews/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [interview] = await db.select().from(interviewsTable).where(eq(interviewsTable.id, id)).limit(1);
  if (!interview) { res.status(404).json({ error: "Interview not found" }); return; }

  res.json({ ...interview, createdAt: interview.createdAt.toISOString(), completedAt: interview.completedAt?.toISOString() ?? null });
});

router.patch("/interviews/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [updated] = await db.update(interviewsTable).set(parsed.data).where(eq(interviewsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Interview not found" }); return; }

  res.json({ ...updated, createdAt: updated.createdAt.toISOString(), completedAt: updated.completedAt?.toISOString() ?? null });
});

router.post("/interviews/:id/complete", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const scores = generateAIScores();
  const now = new Date();

  const [interview] = await db.update(interviewsTable).set({ ...scores, status: "completed", completedAt: now }).where(eq(interviewsTable.id, id)).returning();
  if (!interview) { res.status(404).json({ error: "Interview not found" }); return; }

  await db.update(candidatesTable).set({ status: "completed" }).where(eq(candidatesTable.id, interview.candidateId));
  await db.insert(activitiesTable).values({ candidateId: interview.candidateId, activityType: "interview_completed", severity: "info", details: `Scores: Communication ${scores.communicationScore}, Technical ${scores.technicalScore}, Confidence ${scores.confidenceScore}, Overall ${scores.overallScore}` });

  try {
    const io = getIO();
    io.emit("candidate_status_update", { candidateId: interview.candidateId, status: "completed" });
    io.emit("activity_update", { candidateId: interview.candidateId });
  } catch {}

  res.json({ ...interview, createdAt: interview.createdAt.toISOString(), completedAt: interview.completedAt?.toISOString() ?? null });
});

export default router;
