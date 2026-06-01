import { Link } from "wouter";
import { Video, Shield, BarChart3, ArrowRight, Users, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-sidebar text-sidebar-foreground flex flex-col">
      {/* Nav */}
      <nav className="border-b border-sidebar-border px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center">
            <Video className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-white tracking-tight">InterviewAI</span>
        </div>
        <div className="flex gap-3">
          <Link href="/recruiter/login">
            <Button variant="ghost" size="sm" className="text-sidebar-foreground hover:text-white hover:bg-sidebar-accent" data-testid="link-recruiter">
              Recruiter Login
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-sidebar-foreground hover:text-white hover:bg-sidebar-accent" data-testid="link-login">
              Candidate Login
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm" className="bg-primary hover:bg-primary/90 text-white" data-testid="link-register">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-8 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            AI-Powered Internship Evaluation
          </div>
          <h1 className="text-5xl font-bold text-white leading-tight tracking-tight mb-6">
            Structured video interviews,
            <br />
            <span className="text-primary">automatically evaluated.</span>
          </h1>
          <p className="text-lg text-sidebar-foreground/70 max-w-xl mx-auto mb-10">
            Record your responses to structured questions. Our AI evaluates communication, technical depth, and confidence — giving recruiters instant, objective scores.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-white gap-2 px-8" data-testid="button-start-interview">
                Start Your Interview <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/recruiter/login">
              <Button size="lg" variant="outline" className="border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:text-white gap-2" data-testid="button-recruiter-portal">
                Recruiter Portal
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Feature cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-20 max-w-4xl w-full"
        >
          {[
            {
              icon: Video,
              title: "Recorded Video Responses",
              desc: "Answer 5 structured questions at your own pace with automatic recording.",
            },
            {
              icon: Shield,
              title: "Proctored Environment",
              desc: "Fullscreen mode with tab and focus monitoring ensures a fair process.",
            },
            {
              icon: BarChart3,
              title: "AI Scoring",
              desc: "Instant communication, technical, and confidence scores generated on completion.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="bg-sidebar-accent/50 border border-sidebar-border rounded-xl p-6 text-left"
            >
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-sidebar-foreground/60">{f.desc}</p>
            </div>
          ))}
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="flex gap-10 mt-16"
        >
          {[
            { icon: Users, label: "Candidates evaluated", value: "2,400+" },
            { icon: Clock, label: "Avg. completion time", value: "12 min" },
            { icon: BarChart3, label: "Recruiter time saved", value: "73%" },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-xs text-sidebar-foreground/50 mt-1">{s.label}</div>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
