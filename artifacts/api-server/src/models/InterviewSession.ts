import mongoose from "mongoose";

interface QuestionRecord {
  index: number;
  text: string;
  startedAt?: Date;
  completedAt?: Date;
  timeUsed?: number;
  recorded: boolean;
}

export interface IInterviewSession {
  interviewId: number;
  candidateId: number;
  questions: QuestionRecord[];
  totalQuestions: number;
  completedQuestions: number;
  videoObjectPath?: string | null;
  totalViolations: number;
  violations: Array<{ type: string; questionIndex: number; timestamp: Date }>;
  deviceInfo?: {
    userAgent?: string;
    platform?: string;
  };
  startedAt: Date;
  completedAt?: Date | null;
}

const questionSchema = new mongoose.Schema<QuestionRecord>(
  {
    index: Number,
    text: String,
    startedAt: Date,
    completedAt: Date,
    timeUsed: Number,
    recorded: { type: Boolean, default: false },
  },
  { _id: false }
);

const violationSchema = new mongoose.Schema(
  { type: String, questionIndex: Number, timestamp: Date },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema<IInterviewSession>(
  {
    interviewId: { type: Number, required: true, unique: true, index: true },
    candidateId: { type: Number, required: true, index: true },
    questions: [questionSchema],
    totalQuestions: { type: Number, default: 5 },
    completedQuestions: { type: Number, default: 0 },
    videoObjectPath: { type: String, default: null },
    totalViolations: { type: Number, default: 0 },
    violations: [violationSchema],
    deviceInfo: {
      userAgent: String,
      platform: String,
    },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { collection: "interview_sessions" }
);

export const InterviewSession =
  mongoose.models["InterviewSession"] as mongoose.Model<IInterviewSession> ??
  mongoose.model<IInterviewSession>("InterviewSession", interviewSessionSchema);
