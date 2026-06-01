import { Router } from "express";
import { db } from "@workspace/db";
import { candidatesTable, interviewsTable, activitiesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { isMongoConnected } from "../lib/mongo.js";
import { ActivityLog } from "../models/ActivityLog.js";

const router = Router();

const VIOLATION_TYPES = ["tab_switch", "fullscreen_exit", "camera_disconnect", "mic_disconnect"];

router.get("/dashboard/stats", async (_req, res) => {
  const [candidates, interviews, pgActivities] = await Promise.all([
    db.select().from(candidatesTable),
    db.select().from(interviewsTable),
    db.select().from(activitiesTable),
  ]);

  const violations = pgActivities.filter((a) => VIOLATION_TYPES.includes(a.activityType));
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentViolations = violations.filter((a) => a.timestamp > oneHourAgo).length;

  const completed = interviews.filter((i) => i.status === "completed");
  const scores = completed.map((i) => i.overallScore).filter((s): s is number => s !== null);
  const avgScore = scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;

  // Violation stats from MongoDB if available (more accurate with enriched data)
  let mongoViolationStats: { total: number; recent: number } | null = null;
  if (isMongoConnected()) {
    try {
      const [totalCount, recentCount] = await Promise.all([
        ActivityLog.countDocuments({ activityType: { $in: VIOLATION_TYPES } }),
        ActivityLog.countDocuments({ activityType: { $in: VIOLATION_TYPES }, timestamp: { $gte: oneHourAgo } }),
      ]);
      mongoViolationStats = { total: totalCount, recent: recentCount };
    } catch {}
  }

  res.json({
    totalCandidates: candidates.length,
    completedInterviews: completed.length,
    pendingInterviews: candidates.filter((c) => c.status === "pending").length,
    inProgressInterviews: candidates.filter((c) => c.status === "in_progress").length,
    averageOverallScore: avgScore,
    strongRecommendations: completed.filter((i) => i.recommendation === "Strong Yes").length,
    considerRecommendations: completed.filter((i) => i.recommendation === "Consider").length,
    notRecommendedCount: completed.filter((i) => i.recommendation === "No").length,
    totalViolations: mongoViolationStats?.total ?? violations.length,
    recentViolations: mongoViolationStats?.recent ?? recentViolations,
    mongoConnected: isMongoConnected(),
  });
});

router.get("/dashboard/recent-activity", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 20), 100);

  // Prefer MongoDB for recent activity (has candidateName pre-populated)
  if (isMongoConnected()) {
    try {
      const logs = await ActivityLog.find().sort({ timestamp: -1 }).limit(limit).lean();
      const results = logs.map((l) => ({
        id: l.pgId ?? l._id.toString(),
        candidateId: l.candidateId,
        candidateName: l.candidateName ?? "Unknown",
        activityType: l.activityType,
        severity: l.severity,
        details: l.details ?? null,
        timestamp: (l.timestamp as Date).toISOString(),
        mongoId: l._id.toString(),
      }));
      res.json(results);
      return;
    } catch {}
  }

  // Fallback to PostgreSQL
  const activities = await db.select().from(activitiesTable).orderBy(desc(activitiesTable.timestamp)).limit(limit);
  const results = await Promise.all(
    activities.map(async (a) => {
      const [candidate] = await db.select({ name: candidatesTable.name }).from(candidatesTable).where(eq(candidatesTable.id, a.candidateId)).limit(1);
      return { ...a, candidateName: candidate?.name ?? "Unknown", timestamp: a.timestamp.toISOString() };
    }),
  );
  res.json(results);
});

export default router;
