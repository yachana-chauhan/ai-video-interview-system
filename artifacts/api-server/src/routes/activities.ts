import { Router } from "express";
import { db } from "@workspace/db";
import { activitiesTable, candidatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getIO } from "../lib/socket.js";
import { isMongoConnected } from "../lib/mongo.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { InterviewSession } from "../models/InterviewSession.js";

const router = Router();

const activitySchema = z.object({
  candidateId: z.number(),
  activityType: z.string(),
  severity: z.string(),
  details: z.string().optional(),
  interviewId: z.number().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const VIOLATION_TYPES = ["tab_switch", "fullscreen_exit", "camera_disconnect", "mic_disconnect"];

router.post("/activities", async (req, res) => {
  const parsed = activitySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { candidateId, activityType, severity, details, interviewId, metadata } = parsed.data;

  // Write to PostgreSQL (primary, for relational joins)
  const [pgActivity] = await db.insert(activitiesTable).values({ candidateId, activityType, severity, details }).returning();

  // Fetch candidate name for enrichment
  const [candidate] = await db.select({ name: candidatesTable.name }).from(candidatesTable).where(eq(candidatesTable.id, candidateId)).limit(1);
  const candidateName = candidate?.name ?? "Unknown";

  // Write to MongoDB (document store for rich queries and analytics)
  if (isMongoConnected()) {
    try {
      const mongoDoc = await ActivityLog.create({
        candidateId,
        candidateName,
        interviewId: interviewId ?? null,
        activityType,
        severity,
        details,
        metadata,
        timestamp: pgActivity.timestamp,
        pgId: pgActivity.id,
      });

      // Update the interview session document in MongoDB
      if (interviewId && VIOLATION_TYPES.includes(activityType)) {
        const questionIndex = metadata?.["questionIndex"] as number | undefined;
        await InterviewSession.findOneAndUpdate(
          { interviewId },
          {
            $push: { violations: { type: activityType, questionIndex: questionIndex ?? -1, timestamp: pgActivity.timestamp } },
            $inc: { totalViolations: 1 },
          }
        );
      }

      // Emit socket events with enriched data
      const io = getIO();
      if (VIOLATION_TYPES.includes(activityType)) {
        io.emit("violation_alert", {
          candidateId, candidateName, activityType, severity,
          timestamp: (mongoDoc.timestamp as Date).toISOString(),
          mongoId: mongoDoc._id.toString(),
        });
      }
      io.emit("activity_update", { candidateId });
    } catch (err) {
      req.log?.warn({ err }, "MongoDB activity write failed — PostgreSQL write succeeded");
      // Fall through — PostgreSQL write is the source of truth
    }
  } else {
    // MongoDB not available — emit from PostgreSQL path
    try {
      const io = getIO();
      if (VIOLATION_TYPES.includes(activityType)) {
        io.emit("violation_alert", { candidateId, candidateName, activityType, severity, timestamp: pgActivity.timestamp.toISOString() });
      }
      io.emit("activity_update", { candidateId });
    } catch {}
  }

  res.status(201).json({ ...pgActivity, timestamp: pgActivity.timestamp.toISOString() });
});

export default router;
