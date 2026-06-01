import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/context/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Video, Shield } from "lucide-react";
import { motion } from "framer-motion";

export default function RecruiterLoginPage() {
  const [, setLocation] = useLocation();
  const { setRecruiterLoggedIn } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = () => {
    setLoading(true);
    setTimeout(() => {
      if (email === "recruiter@company.com" && password === "recruiter123") {
        setRecruiterLoggedIn(true);
        setLocation("/recruiter");
      } else {
        toast({ title: "Invalid credentials", description: "Use recruiter@company.com / recruiter123", variant: "destructive" });
        setLoading(false);
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="bg-card border border-card-border rounded-2xl p-8 shadow-lg">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center">
              <Video className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-foreground tracking-tight">InterviewAI</span>
          </div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Recruiter Access</h1>
          </div>
          <p className="text-sm text-muted-foreground mb-6">Sign in to the recruiter dashboard.</p>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground block mb-1.5">Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="recruiter@company.com"
                data-testid="input-recruiter-email"
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground block mb-1.5">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                data-testid="input-recruiter-password"
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              />
            </div>
            <Button
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-white"
              data-testid="button-recruiter-login"
            >
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center mt-4">
            Demo: recruiter@company.com / recruiter123
          </p>
        </div>
      </motion.div>
    </div>
  );
}
