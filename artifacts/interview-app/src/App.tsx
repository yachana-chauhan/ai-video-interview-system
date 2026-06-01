import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/auth";
import LandingPage from "@/pages/landing";
import RegisterPage from "@/pages/register";
import LoginPage from "@/pages/login";
import HardwareCheckPage from "@/pages/hardware-check";
import InstructionsPage from "@/pages/instructions";
import InterviewPage from "@/pages/interview";
import CompletePage from "@/pages/complete";
import RecruiterLoginPage from "@/pages/recruiter/login";
import RecruiterDashboardPage from "@/pages/recruiter/dashboard";
import RecruiterCandidatesPage from "@/pages/recruiter/candidates";
import RecruiterCandidateDetailPage from "@/pages/recruiter/candidate-detail";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/hardware-check" component={HardwareCheckPage} />
      <Route path="/instructions" component={InstructionsPage} />
      <Route path="/interview" component={InterviewPage} />
      <Route path="/interview/complete" component={CompletePage} />
      <Route path="/recruiter/login" component={RecruiterLoginPage} />
      <Route path="/recruiter" component={RecruiterDashboardPage} />
      <Route path="/recruiter/candidates" component={RecruiterCandidatesPage} />
      <Route path="/recruiter/candidates/:id" component={RecruiterCandidateDetailPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
