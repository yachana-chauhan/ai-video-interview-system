import { Router } from "express";
import { db } from "@workspace/db";
import { candidatesTable, interviewsTable, activitiesTable } from "@workspace/db";
import { eq, sql, desc } from "drizzle-orm";

const router = Router();

router.get("/dashboard/stats", async (_req, res) => {
  const candidates = await db.select().from(candidatesTable);
  const interviews = await db.select().from(interviewsTable);
  const activities = await db.select().from(activitiesTable);

  const violationTypes = ["tab_switch", "fullscreen_exit", "camera_disconnect", "mic_disconnect"];
  const violations = activities.filter((a) => violationTypes.includes(a.activityType));
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentViolations = violations.filter((a) => a.timestamp > oneHourAgo).length;

  const completed = interviews.filter((i) => i.status === "completed");
  const scores = completed
    .map((i) => i.overallScore)
    .filter((s): s is number => s !== null);
  const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;

  res.json({
    totalCandidates: candidates.length,
    completedInterviews: completed.length,
    pendingInterviews: candidates.filter((c) => c.status === "pending").length,
    inProgressInterviews: candidates.filter((c) => c.status === "in_progress").length,
    averageOverallScore: avgScore !== null ? Math.round(avgScore * 10) / 10 : null,
    strongRecommendations: completed.filter((i) => i.recommendation === "Strong Yes").length,
    considerRecommendations: completed.filter((i) => i.recommendation === "Consider").length,
    notRecommendedCount: completed.filter((i) => i.recommendation === "No").length,
    totalViolations: violations.length,
    recentViolations,
  });
});

router.get("/dashboard/recent-activity", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 20), 100);

  const activities = await db
    .select()
    .from(activitiesTable)
    .orderBy(desc(activitiesTable.timestamp))
    .limit(limit);

  const results = await Promise.all(
    activities.map(async (a) => {
      const [candidate] = await db
        .select({ name: candidatesTable.name })
        .from(candidatesTable)
        .where(eq(candidatesTable.id, a.candidateId))
        .limit(1);
      return {
        ...a,
        candidateName: candidate?.name ?? "Unknown",
        timestamp: a.timestamp.toISOString(),
      };
    }),
  );

  res.json(results);
});

export default router;
