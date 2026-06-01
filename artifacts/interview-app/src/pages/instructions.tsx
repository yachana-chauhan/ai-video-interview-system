import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { useEffect } from "react";
import { CheckCircle, AlertTriangle, Clock, Mic, Camera, Maximize, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const rules = [
  { icon: Clock, text: "Each question has a 90-second time limit. Answer when ready." },
  { icon: Maximize, text: "The interview runs in fullscreen. Do not exit fullscreen mode." },
  { icon: Camera, text: "Your webcam must remain visible and active throughout." },
  { icon: Mic, text: "Speak clearly — your audio and video are being recorded." },
  { icon: AlertTriangle, text: "Do not switch tabs or open other windows during the interview." },
  { icon: CheckCircle, text: "5 questions in total. You will proceed question-by-question." },
];

export default function InstructionsPage() {
  const [, setLocation] = useLocation();
  const { candidate } = useAuth();

  useEffect(() => {
    if (!candidate) setLocation("/login");
  }, [candidate]);

  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl"
      >
        <div className="bg-card border border-card-border rounded-2xl p-8 shadow-lg">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">Before you begin</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Read these instructions carefully. The interview will start in fullscreen mode.
            </p>
          </div>

          <div className="space-y-3 mb-8">
            {rules.map((rule, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
              >
                <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <rule.icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm text-foreground">{rule.text}</span>
              </motion.div>
            ))}
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-6">
            <div className="flex gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-medium text-foreground">Violations are tracked</div>
                <div className="text-muted-foreground mt-0.5">
                  Tab switches, fullscreen exits, and device disconnections are logged and visible to recruiters.
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Interviewing as <span className="text-foreground font-medium">{candidate?.name}</span>
            </div>
            <Button
              onClick={() => setLocation("/interview")}
              className="bg-primary hover:bg-primary/90 text-white gap-2"
              data-testid="button-start-interview"
            >
              Start Interview <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
