import { useParams, Link } from "wouter";
import RecruiterLayout from "@/components/recruiter-layout";
import {
  useGetCandidate,
  useGetCandidateActivities,
  getGetCandidateQueryKey,
  getGetCandidateActivitiesQueryKey,
} from "@workspace/api-client-react";
import { ArrowLeft, AlertTriangle, CheckCircle, Clock, Zap, Video, Mic, Camera } from "lucide-react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, PolarRadiusAxis } from "recharts";
import { motion } from "framer-motion";

const ACTIVITY_ICONS: Record<string, typeof AlertTriangle> = {
  tab_switch: AlertTriangle,
  fullscreen_exit: AlertTriangle,
  camera_disconnect: Camera,
  mic_disconnect: Mic,
  interview_started: Video,
  interview_completed: CheckCircle,
};

const ACTIVITY_LABELS: Record<string, string> = {
  tab_switch: "Tab Switch",
  fullscreen_exit: "Fullscreen Exit",
  camera_disconnect: "Camera Disconnect",
  mic_disconnect: "Mic Disconnect",
  interview_started: "Interview Started",
  interview_completed: "Interview Completed",
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: "text-red-400 bg-red-500/10 border-red-500/20",
  warning: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  info: "text-primary bg-primary/10 border-primary/20",
};

const RECOMM_STYLES: Record<string, string> = {
  "Strong Yes": "text-green-400 bg-green-500/10 border-green-500/20",
  "Consider": "text-amber-400 bg-amber-500/10 border-amber-500/20",
  "No": "text-red-400 bg-red-500/10 border-red-500/20",
};

function ScoreGauge({ label, score }: { label: string; score: number | null | undefined }) {
  const pct = score != null ? Math.round((score / 10) * 100) : 0;
  const color = score == null ? "#6b7280" : score >= 8 ? "#22c55e" : score >= 6 ? "#3b82f6" : "#ef4444";
  const r = 28;
  const circumference = 2 * Math.PI * r;
  const dash = circumference * 0.75;
  const offset = dash - (pct / 100) * dash;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="72" height="72" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5"
          strokeDasharray={`${dash} ${circumference - dash}`} strokeDashoffset={-circumference * 0.125}
          strokeLinecap="round" />
        <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={`${dash} ${circumference - dash}`} strokeDashoffset={-circumference * 0.125 + offset}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.8s ease" }} />
        <text x="36" y="38" textAnchor="middle" dominantBaseline="middle" fill="white" fontSize="12" fontWeight="600">
          {score != null ? score.toFixed(1) : "—"}
        </text>
      </svg>
      <span className="text-xs text-sidebar-foreground/50">{label}</span>
    </div>
  );
}

export default function RecruiterCandidateDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);

  const { data: candidate, isLoading } = useGetCandidate(id, {
    query: { enabled: !!id, queryKey: getGetCandidateQueryKey(id) },
  });

  const { data: activities } = useGetCandidateActivities(id, {
    query: { enabled: !!id, queryKey: getGetCandidateActivitiesQueryKey(id) },
  });

  const iv = candidate?.interview as {
    overallScore?: number | null;
    communicationScore?: number | null;
    technicalScore?: number | null;
    confidenceScore?: number | null;
    recommendation?: string | null;
    status?: string;
    completedAt?: string | null;
  } | null | undefined;

  const radarData = iv
    ? [
        { subject: "Communication", score: iv.communicationScore ?? 0 },
        { subject: "Technical", score: iv.technicalScore ?? 0 },
        { subject: "Confidence", score: iv.confidenceScore ?? 0 },
      ]
    : [];

  const violations = activities?.filter((a) =>
    ["tab_switch", "fullscreen_exit", "camera_disconnect", "mic_disconnect"].includes(a.activityType),
  ) ?? [];

  if (isLoading) {
    return (
      <RecruiterLayout>
        <div className="p-8 space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-xl bg-sidebar-accent/30 animate-pulse" />)}
        </div>
      </RecruiterLayout>
    );
  }

  if (!candidate) {
    return (
      <RecruiterLayout>
        <div className="p-8 text-center text-sidebar-foreground/50">Candidate not found.</div>
      </RecruiterLayout>
    );
  }

  return (
    <RecruiterLayout>
      <div className="p-8">
        <Link href="/recruiter/candidates">
          <button className="flex items-center gap-1.5 text-sidebar-foreground/50 hover:text-white text-sm mb-6 transition-colors" data-testid="link-back">
            <ArrowLeft className="w-4 h-4" /> Candidates
          </button>
        </Link>

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">{candidate.name}</h1>
            <p className="text-sidebar-foreground/50 text-sm">{candidate.email}</p>
          </div>
          <div className="flex items-center gap-3">
            {violations.length > 0 && (
              <span className="flex items-center gap-1.5 text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-full">
                <AlertTriangle className="w-3.5 h-3.5" />
                {violations.length} violation{violations.length !== 1 ? "s" : ""}
              </span>
            )}
            {iv?.recommendation && (
              <span className={`text-sm font-medium px-3 py-1.5 rounded-full border ${RECOMM_STYLES[iv.recommendation] ?? ""}`}>
                {iv.recommendation}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Scores */}
          <div className="lg:col-span-2 space-y-6">
            {iv?.status === "completed" ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-sidebar-accent/20 border border-sidebar-border rounded-xl p-6"
              >
                <h2 className="text-sm font-semibold text-white mb-5">Score Breakdown</h2>
                <div className="flex items-center gap-8">
                  <div className="flex gap-6">
                    <ScoreGauge label="Communication" score={iv.communicationScore} />
                    <ScoreGauge label="Technical" score={iv.technicalScore} />
                    <ScoreGauge label="Confidence" score={iv.confidenceScore} />
                    <ScoreGauge label="Overall" score={iv.overallScore} />
                  </div>
                  {radarData.length > 0 && (
                    <div className="flex-1 h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={radarData}>
                          <PolarGrid stroke="rgba(255,255,255,0.07)" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }} />
                          <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
                          <Radar dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
                {iv.completedAt && (
                  <p className="text-xs text-sidebar-foreground/30 mt-4">
                    Completed {new Date(iv.completedAt).toLocaleString()}
                  </p>
                )}
              </motion.div>
            ) : (
              <div className="bg-sidebar-accent/20 border border-sidebar-border rounded-xl p-6">
                <h2 className="text-sm font-semibold text-white mb-3">Scores</h2>
                <div className="flex items-center gap-2 text-sidebar-foreground/50 text-sm">
                  <Clock className="w-4 h-4" />
                  {candidate.status === "in_progress" ? "Interview in progress..." : "Interview not yet completed."}
                </div>
              </div>
            )}

            {/* Video section */}
            <div className="bg-sidebar-accent/20 border border-sidebar-border rounded-xl p-6">
              <h2 className="text-sm font-semibold text-white mb-4">Interview Recording</h2>
              <div className="bg-black rounded-lg aspect-video flex items-center justify-center border border-sidebar-border">
                <div className="text-center">
                  <Video className="w-10 h-10 text-sidebar-foreground/20 mx-auto mb-2" />
                  <p className="text-xs text-sidebar-foreground/30">
                    {iv?.status === "completed" ? "Recording processing..." : "No recording available yet."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Activity timeline */}
          <div className="bg-sidebar-accent/20 border border-sidebar-border rounded-xl p-5 h-fit">
            <h2 className="text-sm font-semibold text-white mb-4">Activity Timeline</h2>
            {!activities?.length ? (
              <p className="text-sm text-sidebar-foreground/40">No activity recorded.</p>
            ) : (
              <div className="space-y-3">
                {activities.map((a) => {
                  const Icon = ACTIVITY_ICONS[a.activityType] ?? AlertTriangle;
                  return (
                    <div key={a.id} className="flex gap-3 items-start" data-testid={`activity-${a.id}`}>
                      <div className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${SEVERITY_STYLES[a.severity] ?? SEVERITY_STYLES.info}`}>
                        <Icon className="w-3 h-3" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-white">
                          {ACTIVITY_LABELS[a.activityType] ?? a.activityType}
                        </div>
                        {a.details && (
                          <div className="text-xs text-sidebar-foreground/40 mt-0.5 truncate">{a.details}</div>
                        )}
                        <div className="text-xs text-sidebar-foreground/30 mt-0.5">
                          {new Date(a.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </RecruiterLayout>
  );
}
