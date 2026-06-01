import mongoose from "mongoose";

export interface IActivityLog {
  candidateId: number;
  candidateName?: string;
  interviewId?: number | null;
  activityType: string;
  severity: string;
  details?: string;
  metadata?: Record<string, unknown>;
  timestamp: Date;
  pgId?: number;
}

const activityLogSchema = new mongoose.Schema<IActivityLog>(
  {
    candidateId: { type: Number, required: true, index: true },
    candidateName: { type: String },
    interviewId: { type: Number, default: null },
    activityType: { type: String, required: true, index: true },
    severity: { type: String, required: true },
    details: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now, index: true },
    pgId: { type: Number },
  },
  { collection: "activity_logs" }
);

activityLogSchema.index({ candidateId: 1, timestamp: -1 });
activityLogSchema.index({ activityType: 1, timestamp: -1 });

export const ActivityLog = mongoose.models["ActivityLog"] as mongoose.Model<IActivityLog> ??
  mongoose.model<IActivityLog>("ActivityLog", activityLogSchema);
