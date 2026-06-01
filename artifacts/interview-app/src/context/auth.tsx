import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

interface CandidateSession {
  id: number;
  name: string;
  email: string;
  token: string;
  interviewId?: number;
}

interface AuthContextType {
  candidate: CandidateSession | null;
  setCandidate: (c: CandidateSession | null) => void;
  recruiterLoggedIn: boolean;
  setRecruiterLoggedIn: (v: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [candidate, setCandidateState] = useState<CandidateSession | null>(() => {
    try {
      const raw = localStorage.getItem("candidate_session");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [recruiterLoggedIn, setRecruiterLoggedInState] = useState<boolean>(() => {
    return localStorage.getItem("recruiter_logged_in") === "true";
  });

  const setCandidate = (c: CandidateSession | null) => {
    setCandidateState(c);
    if (c) {
      localStorage.setItem("candidate_session", JSON.stringify(c));
    } else {
      localStorage.removeItem("candidate_session");
    }
  };

  const setRecruiterLoggedIn = (v: boolean) => {
    setRecruiterLoggedInState(v);
    if (v) {
      localStorage.setItem("recruiter_logged_in", "true");
    } else {
      localStorage.removeItem("recruiter_logged_in");
    }
  };

  const logout = () => {
    setCandidate(null);
    setRecruiterLoggedIn(false);
  };

  return (
    <AuthContext.Provider
      value={{ candidate, setCandidate, recruiterLoggedIn, setRecruiterLoggedIn, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
