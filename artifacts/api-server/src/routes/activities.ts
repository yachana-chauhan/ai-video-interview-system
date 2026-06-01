import { Router } from "express";
import { db } from "@workspace/db";
import { activitiesTable, candidatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getIO } from "../lib/socket.js";

const router = Router();

const activitySchema = z.object({
  candidateId: z.number(),
  activityType: z.string(),
  severity: z.string(),
  details: z.string().optional(),
});

router.post("/activities", async (req, res) => {
  const parsed = activitySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [activity] = await db.insert(activitiesTable).values(parsed.data).returning();

  try {
    const io = getIO();
    const violations = ["tab_switch", "fullscreen_exit", "camera_disconnect", "mic_disconnect"];
    if (violations.includes(activity.activityType)) {
      const [candidate] = await db.select({ name: candidatesTable.name }).from(candidatesTable).where(eq(candidatesTable.id, activity.candidateId)).limit(1);
      io.emit("violation_alert", { candidateId: activity.candidateId, candidateName: candidate?.name ?? "Unknown", activityType: activity.activityType, severity: activity.severity, timestamp: activity.timestamp.toISOString() });
    }
    io.emit("activity_update", { candidateId: activity.candidateId });
  } catch {}

  res.status(201).json({ ...activity, timestamp: activity.timestamp.toISOString() });
});

export default router;
