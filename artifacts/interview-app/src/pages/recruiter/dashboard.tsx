import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import RecruiterLayout from "@/components/recruiter-layout";
import {
  useGetDashboardStats,
  useGetRecentActivity,
  getGetDashboardStatsQueryKey,
  getGetRecentActivityQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Users, CheckCircle, Clock, AlertTriangle, TrendingUp, Activity, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { io } from "socket.io-client";

const VIOLATION_LABELS: Record<string, string> = {
  tab_switch: "Tab Switch",
  fullscreen_exit: "Fullscreen Exit",
  camera_disconnect: "Camera Disconnect",
  mic_disconnect: "Mic Disconnect",
  interview_started: "Interview Started",
  interview_completed: "Interview Completed",
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-red-500/10 text-red-400 border-red-500/20",
  warning: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  info: "bg-primary/10 text-primary border-primary/20",
};

export default function RecruiterDashboardPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity({ limit: 20 });

  // Socket.io real-time
  useEffect(() => {
    const socket = io(window.location.origin, { path: "/api/socket.io", transports: ["websocket", "polling"] });

    socket.on("violation_alert", (data: { candidateName: string; activityType: string }) => {
      toast({
        title: "Violation Detected",
        description: `${data.candidateName}: ${VIOLATION_LABELS[data.activityType] ?? data.activityType}`,
        variant: "destructive",
      });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });
    });

    socket.on("candidate_status_update", () => {
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    });

    socket.on("activity_update", () => {
      queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });
    });

    // Fallback polling every 30s
    const poll = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });
    }, 30_000);

    return () => { socket.disconnect(); clearInterval(poll); };
  }, []);

  const statCards = [
    { label: "Total Candidates", value: stats?.totalCandidates ?? 0, icon: Users, color: "text-primary", bg: "bg-primary/10" },
    { label: "Completed", value: stats?.completedInterviews ?? 0, icon: CheckCircle, color: "text-green-500", bg: "bg-green-500/10" },
    { label: "In Progress", value: stats?.inProgressInterviews ?? 0, icon: Zap, color: "text-amber-500", bg: "bg-amber-500/10" },
    { label: "Pending", value: stats?.pendingInterviews ?? 0, icon: Clock, color: "text-muted-foreground", bg: "bg-muted/20" },
    { label: "Avg Score", value: stats?.averageOverallScore != null ? `${stats.averageOverallScore}/10` : "—", icon: TrendingUp, color: "text-primary", bg: "bg-primary/10" },
    { label: "Total Violations", value: stats?.totalViolations ?? 0, icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10" },
  ];

  return (
    <RecruiterLayout>
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sidebar-foreground/50 text-sm mt-1">Real-time overview of all interview sessions.</p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-sidebar-accent/40 border border-sidebar-border rounded-xl p-4"
              data-testid={`stat-${card.label.toLowerCase().replace(/\s/g, "-")}`}
            >
              <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center mb-3`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className="text-2xl font-bold text-white">{statsLoading ? "—" : card.value}</div>
              <div className="text-xs text-sidebar-foreground/50 mt-0.5">{card.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Recommendations breakdown */}
        {stats && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[
              { label: "Strong Yes", count: stats.strongRecommendations, color: "text-green-400", border: "border-green-500/20", bg: "bg-green-500/5" },
              { label: "Consider", count: stats.considerRecommendations, color: "text-amber-400", border: "border-amber-500/20", bg: "bg-amber-500/5" },
              { label: "Not Recommended", count: stats.notRecommendedCount, color: "text-red-400", border: "border-red-500/20", bg: "bg-red-500/5" },
            ].map((r) => (
              <div key={r.label} className={`border ${r.border} ${r.bg} rounded-xl p-4 flex items-center justify-between`}>
                <span className="text-sm text-sidebar-foreground/60">{r.label}</span>
                <span className={`text-2xl font-bold ${r.color}`}>{r.count}</span>
              </div>
            ))}
          </div>
        )}

        {/* Recent activity feed */}
        <div className="bg-sidebar-accent/20 border border-sidebar-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-sidebar-border flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-white">Live Activity Feed</h2>
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse ml-auto" />
          </div>
          {activityLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 rounded-lg bg-sidebar-accent/30 animate-pulse" />
              ))}
            </div>
          ) : !activity?.length ? (
            <div className="p-10 text-center text-sidebar-foreground/40 text-sm">No activity yet.</div>
          ) : (
            <div className="divide-y divide-sidebar-border">
              {activity.map((item) => (
                <div key={item.id} className="px-5 py-3 flex items-center gap-4 hover:bg-sidebar-accent/20 transition-colors" data-testid={`activity-item-${item.id}`}>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${SEVERITY_STYLES[item.severity] ?? SEVERITY_STYLES.info}`}>
                    {VIOLATION_LABELS[item.activityType] ?? item.activityType}
                  </span>
                  <span className="text-sm text-white font-medium">{item.candidateName}</span>
                  {item.details && <span className="text-xs text-sidebar-foreground/40 truncate">{item.details}</span>}
                  <span className="ml-auto text-xs text-sidebar-foreground/30 shrink-0">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </RecruiterLayout>
  );
}
