import { Router } from "express";
import { z } from "zod";
import { isMongoConnected } from "../lib/mongo.js";
import { InterviewSession } from "../models/InterviewSession.js";

const router = Router();

const QUESTIONS = [
  "Tell me about yourself and why you're interested in this internship position.",
  "Describe a challenging project you've worked on. What was your role and what did you learn?",
  "How do you approach debugging a complex technical problem you've never seen before?",
  "Where do you see yourself professionally in the next 3-5 years?",
  "What's a technology or concept you've recently learned and why did you find it interesting?",
];

const startSchema = z.object({
  interviewId: z.number(),
  candidateId: z.number(),
  userAgent: z.string().optional(),
  platform: z.string().optional(),
});

const updateSchema = z.object({
  completedQuestions: z.number().optional(),
  videoObjectPath: z.string().optional(),
  completedAt: z.string().optional(),
  questionTimings: z.array(z.object({
    index: z.number(),
    startedAt: z.string().optional(),
    completedAt: z.string().optional(),
    timeUsed: z.number().optional(),
    recorded: z.boolean().optional(),
  })).optional(),
});

// POST /sessions — create or replace session doc
router.post("/sessions", async (req, res) => {
  if (!isMongoConnected()) { res.status(503).json({ error: "MongoDB not available" }); return; }

  const parsed = startSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { interviewId, candidateId, userAgent, platform } = parsed.data;

  const session = await InterviewSession.findOneAndUpdate(
    { interviewId },
    {
      $setOnInsert: {
        interviewId,
        candidateId,
        questions: QUESTIONS.map((text, index) => ({ index, text, recorded: false })),
        totalQuestions: QUESTIONS.length,
        completedQuestions: 0,
        totalViolations: 0,
        violations: [],
        startedAt: new Date(),
        deviceInfo: { userAgent, platform },
      },
    },
    { upsert: true, new: true }
  );

  res.status(201).json(session);
});

// GET /sessions/:interviewId — get session document
router.get("/sessions/:interviewId", async (req, res) => {
  if (!isMongoConnected()) { res.status(503).json({ error: "MongoDB not available" }); return; }

  const interviewId = Number(req.params.interviewId);
  if (isNaN(interviewId)) { res.status(400).json({ error: "Invalid interviewId" }); return; }

  const session = await InterviewSession.findOne({ interviewId }).lean();
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  res.json(session);
});

// PATCH /sessions/:interviewId — update session document
router.patch("/sessions/:interviewId", async (req, res) => {
  if (!isMongoConnected()) { res.status(503).json({ error: "MongoDB not available" }); return; }

  const interviewId = Number(req.params.interviewId);
  if (isNaN(interviewId)) { res.status(400).json({ error: "Invalid interviewId" }); return; }

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { completedQuestions, videoObjectPath, completedAt, questionTimings } = parsed.data;

  const updateOps: Record<string, unknown> = {};
  if (completedQuestions !== undefined) updateOps["completedQuestions"] = completedQuestions;
  if (videoObjectPath !== undefined) updateOps["videoObjectPath"] = videoObjectPath;
  if (completedAt !== undefined) updateOps["completedAt"] = new Date(completedAt);

  if (questionTimings?.length) {
    const arrayFilters = questionTimings.map((_, i) => ({ [`qt${i}.index`]: questionTimings[i]!.index }));
    const updates: Record<string, unknown> = {};
    questionTimings.forEach((qt, i) => {
      if (qt.startedAt !== undefined) updates[`questions.$[qt${i}].startedAt`] = new Date(qt.startedAt);
      if (qt.completedAt !== undefined) updates[`questions.$[qt${i}].completedAt`] = new Date(qt.completedAt);
      if (qt.timeUsed !== undefined) updates[`questions.$[qt${i}].timeUsed`] = qt.timeUsed;
      if (qt.recorded !== undefined) updates[`questions.$[qt${i}].recorded`] = qt.recorded;
    });
    const session = await InterviewSession.findOneAndUpdate(
      { interviewId },
      { $set: { ...updateOps, ...updates } },
      { new: true, arrayFilters }
    ).lean();
    if (!session) { res.status(404).json({ error: "Session not found" }); return; }
    res.json(session);
    return;
  }

  const session = await InterviewSession.findOneAndUpdate(
    { interviewId },
    { $set: updateOps },
    { new: true }
  ).lean();
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }
  res.json(session);
});

// GET /sessions/candidate/:candidateId — all sessions for a candidate
router.get("/sessions/candidate/:candidateId", async (req, res) => {
  if (!isMongoConnected()) { res.status(503).json({ error: "MongoDB not available" }); return; }

  const candidateId = Number(req.params.candidateId);
  if (isNaN(candidateId)) { res.status(400).json({ error: "Invalid candidateId" }); return; }

  const sessions = await InterviewSession.find({ candidateId }).sort({ startedAt: -1 }).lean();
  res.json(sessions);
});

// GET /activity-logs/:candidateId — MongoDB activity log for a candidate
router.get("/activity-logs/:candidateId", async (req, res) => {
  if (!isMongoConnected()) { res.status(503).json({ error: "MongoDB not available" }); return; }

  const candidateId = Number(req.params.candidateId);
  if (isNaN(candidateId)) { res.status(400).json({ error: "Invalid candidateId" }); return; }

  const { ActivityLog } = await import("../models/ActivityLog.js");
  const logs = await ActivityLog.find({ candidateId }).sort({ timestamp: 1 }).lean();
  res.json(logs);
});

// GET /activity-logs — recent activity from MongoDB
router.get("/activity-logs", async (req, res) => {
  if (!isMongoConnected()) { res.status(503).json({ error: "MongoDB not available" }); return; }

  const limit = Math.min(Number(req.query.limit ?? 20), 100);
  const { ActivityLog } = await import("../models/ActivityLog.js");
  const logs = await ActivityLog.find().sort({ timestamp: -1 }).limit(limit).lean();
  res.json(logs);
});

export default router;
