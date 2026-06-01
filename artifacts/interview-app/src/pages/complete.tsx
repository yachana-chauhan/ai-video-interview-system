import { useAuth } from "@/context/auth";
import { useGetInterview } from "@workspace/api-client-react";
import { getGetInterviewQueryKey } from "@workspace/api-client-react";
import { CheckCircle, BarChart3, Star } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

function ScoreBar({ label, score }: { label: string; score: number | null | undefined }) {
  const pct = score != null ? Math.round((score / 10) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground">{score != null ? score.toFixed(1) : "—"}/10</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="h-full rounded-full bg-primary"
        />
      </div>
    </div>
  );
}

export default function CompletePage() {
  const { candidate } = useAuth();
  const interviewId = candidate?.interviewId;

  const { data: interview, isLoading } = useGetInterview(interviewId ?? 0, {
    query: { enabled: !!interviewId, queryKey: getGetInterviewQueryKey(interviewId ?? 0) },
  });

  const recommColors: Record<string, string> = {
    "Strong Yes": "text-green-500 bg-green-500/10 border-green-500/20",
    "Consider": "text-amber-500 bg-amber-500/10 border-amber-500/20",
    "No": "text-red-500 bg-red-500/10 border-red-500/20",
  };

  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg"
      >
        <div className="bg-card border border-card-border rounded-2xl p-8 shadow-xl">
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4"
            >
              <CheckCircle className="w-8 h-8 text-green-500" />
            </motion.div>
            <h1 className="text-2xl font-bold text-foreground">Interview Complete</h1>
            <p className="text-muted-foreground text-sm mt-2">
              Thank you, {candidate?.name ?? "Candidate"}. Your responses have been submitted for review.
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-8 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : interview?.status === "completed" ? (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <BarChart3 className="w-4 h-4 text-primary" />
                AI Evaluation Results
              </div>
              <ScoreBar label="Communication" score={interview.communicationScore} />
              <ScoreBar label="Technical" score={interview.technicalScore} />
              <ScoreBar label="Confidence" score={interview.confidenceScore} />
              <ScoreBar label="Overall Score" score={interview.overallScore} />

              {interview.recommendation && (
                <div className="pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Star className="w-4 h-4" /> Recommendation
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${recommColors[interview.recommendation] ?? "text-foreground bg-muted border-border"}`}>
                      {interview.recommendation}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground text-sm">
              Your evaluation is being processed. Results will be available shortly.
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-border text-center">
            <p className="text-xs text-muted-foreground mb-4">
              You will be contacted by the recruitment team with next steps.
            </p>
            <Link href="/">
              <Button variant="outline" className="w-full" data-testid="button-home">
                Return to Home
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
