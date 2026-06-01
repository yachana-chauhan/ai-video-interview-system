import { useState } from "react";
import { Link } from "wouter";
import RecruiterLayout from "@/components/recruiter-layout";
import { useListCandidates, getListCandidatesQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ChevronRight, AlertTriangle, CheckCircle, Clock, Zap } from "lucide-react";
import { motion } from "framer-motion";

const STATUS_STYLES: Record<string, { label: string; icon: typeof Clock; color: string; bg: string }> = {
  pending: { label: "Pending", icon: Clock, color: "text-muted-foreground", bg: "bg-muted/30" },
  in_progress: { label: "In Progress", icon: Zap, color: "text-amber-400", bg: "bg-amber-500/10" },
  completed: { label: "Completed", icon: CheckCircle, color: "text-green-400", bg: "bg-green-500/10" },
};

const RECOMM_STYLES: Record<string, string> = {
  "Strong Yes": "text-green-400 bg-green-500/10 border-green-500/20",
  "Consider": "text-amber-400 bg-amber-500/10 border-amber-500/20",
  "No": "text-red-400 bg-red-500/10 border-red-500/20",
};

export default function RecruiterCandidatesPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [recommFilter, setRecommFilter] = useState("all");

  const { data: candidates, isLoading } = useListCandidates(
    {
      search: search || undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      recommendation: recommFilter !== "all" ? recommFilter : undefined,
    },
    {
      query: {
        queryKey: getListCandidatesQueryKey({ search: search || undefined, status: statusFilter !== "all" ? statusFilter : undefined }),
      },
    },
  );

  return (
    <RecruiterLayout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Candidates</h1>
          <p className="text-sidebar-foreground/50 text-sm mt-1">
            {isLoading ? "Loading..." : `${candidates?.length ?? 0} candidates`}
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sidebar-foreground/40" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="pl-9 bg-sidebar-accent/40 border-sidebar-border text-white placeholder:text-sidebar-foreground/40"
              data-testid="input-search"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 bg-sidebar-accent/40 border-sidebar-border text-sidebar-foreground" data-testid="select-status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={recommFilter} onValueChange={setRecommFilter}>
            <SelectTrigger className="w-44 bg-sidebar-accent/40 border-sidebar-border text-sidebar-foreground" data-testid="select-recommendation">
              <SelectValue placeholder="Recommendation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Recommendations</SelectItem>
              <SelectItem value="Strong Yes">Strong Yes</SelectItem>
              <SelectItem value="Consider">Consider</SelectItem>
              <SelectItem value="No">Not Recommended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="bg-sidebar-accent/20 border border-sidebar-border rounded-xl overflow-hidden">
          <div className="grid grid-cols-[1fr_160px_100px_100px_100px_100px_40px] px-5 py-3 border-b border-sidebar-border text-xs font-medium text-sidebar-foreground/40 uppercase tracking-wider">
            <div>Candidate</div>
            <div>Interview Date</div>
            <div>Status</div>
            <div>Overall</div>
            <div>Violations</div>
            <div>Recommendation</div>
            <div />
          </div>

          {isLoading ? (
            <div className="divide-y divide-sidebar-border">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="grid grid-cols-[1fr_160px_100px_100px_100px_100px_40px] px-5 py-4 gap-2">
                  {[180, 100, 80, 60, 60, 80, 20].map((w, j) => (
                    <div key={j} className={`h-4 rounded bg-sidebar-accent/40 animate-pulse`} style={{ width: w }} />
                  ))}
                </div>
              ))}
            </div>
          ) : !candidates?.length ? (
            <div className="py-16 text-center text-sidebar-foreground/40 text-sm">
              No candidates found.
            </div>
          ) : (
            <div className="divide-y divide-sidebar-border">
              {candidates.map((c, i) => {
                const st = STATUS_STYLES[c.status] ?? STATUS_STYLES.pending;
                const iv = c.interview as { overallScore?: number | null; recommendation?: string | null } | null | undefined;
                return (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="grid grid-cols-[1fr_160px_100px_100px_100px_100px_40px] px-5 py-3.5 items-center hover:bg-sidebar-accent/20 transition-colors"
                    data-testid={`candidate-row-${c.id}`}
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{c.name}</div>
                      <div className="text-xs text-sidebar-foreground/40">{c.email}</div>
                    </div>
                    <div className="text-xs text-sidebar-foreground/50">
                      {c.interviewDate ? new Date(c.interviewDate).toLocaleDateString() : "—"}
                    </div>
                    <div>
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${st.bg} ${st.color}`}>
                        <st.icon className="w-3 h-3" />
                        {st.label}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-white">
                      {iv?.overallScore != null ? `${iv.overallScore}/10` : "—"}
                    </div>
                    <div>
                      {c.violationCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                          <AlertTriangle className="w-3 h-3" />
                          {c.violationCount}
                        </span>
                      ) : (
                        <span className="text-xs text-sidebar-foreground/30">0</span>
                      )}
                    </div>
                    <div>
                      {iv?.recommendation ? (
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${RECOMM_STYLES[iv.recommendation] ?? ""}`}>
                          {iv.recommendation}
                        </span>
                      ) : (
                        <span className="text-xs text-sidebar-foreground/30">—</span>
                      )}
                    </div>
                    <Link href={`/recruiter/candidates/${c.id}`}>
                      <button className="p-1 rounded hover:bg-sidebar-accent transition-colors" data-testid={`button-view-candidate-${c.id}`}>
                        <ChevronRight className="w-4 h-4 text-sidebar-foreground/40" />
                      </button>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </RecruiterLayout>
  );
}
