import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { useToast } from "@/hooks/use-toast";
import { useCreateInterview, useCompleteInterview, useLogActivity, useUpdateInterview } from "@workspace/api-client-react";
import { AlertTriangle, Mic, Camera, ChevronRight, Upload } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const QUESTIONS = [
  "Tell me about yourself and why you're interested in this internship position.",
  "Describe a challenging project you've worked on. What was your role and what did you learn?",
  "How do you approach debugging a complex technical problem you've never seen before?",
  "Where do you see yourself professionally in the next 3-5 years?",
  "What's a technology or concept you've recently learned and why did you find it interesting?",
];

const QUESTION_TIME = 90;

type ViolationWarning = { message: string; id: number };

async function requestUploadUrl(name: string, size: number, contentType: string): Promise<{ uploadURL: string; objectPath: string }> {
  const res = await fetch("/api/storage/uploads/request-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, size, contentType }),
  });
  if (!res.ok) throw new Error("Failed to get upload URL");
  return res.json();
}

async function apiPost(path: string, body: unknown): Promise<void> {
  try {
    await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {}
}

async function apiPatch(path: string, body: unknown): Promise<void> {
  try {
    await fetch(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {}
}

export default function InterviewPage() {
  const [, setLocation] = useLocation();
  const { candidate, setCandidate } = useAuth();
  const { toast } = useToast();

  const [interviewId, setInterviewId] = useState<number | null>(null);
  const [phase, setPhase] = useState<"starting" | "recording" | "uploading" | "done">("starting");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);
  const [isRecording, setIsRecording] = useState(false);
  const [warnings, setWarnings] = useState<ViolationWarning[]>([]);
  const [violationCount, setViolationCount] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const warningIdRef = useRef(0);
  const interviewIdRef = useRef<number | null>(null);

  // Session tracking refs
  const questionStartTimesRef = useRef<Record<number, number>>({});
  const sessionCreatedRef = useRef(false);

  const createInterview = useCreateInterview();
  const completeInterview = useCompleteInterview();
  const updateInterview = useUpdateInterview();
  const logActivity = useLogActivity();

  useEffect(() => {
    if (!candidate) { setLocation("/login"); return; }
    initInterview();
    return cleanup;
  }, []);

  async function createMongoSession(ivId: number) {
    if (sessionCreatedRef.current) return;
    sessionCreatedRef.current = true;
    await apiPost("/api/sessions", {
      interviewId: ivId,
      candidateId: candidate!.id,
      userAgent: navigator.userAgent,
      platform: navigator.platform,
    });
  }

  async function patchMongoSession(ivId: number, data: Record<string, unknown>) {
    await apiPatch(`/api/sessions/${ivId}`, data);
  }

  async function initInterview() {
    if (!candidate) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      await document.documentElement.requestFullscreen().catch(() => {});

      createInterview.mutate(
        { data: { candidateId: candidate.id } },
        {
          onSuccess: async (interview) => {
            setInterviewId(interview.id);
            interviewIdRef.current = interview.id;
            const c = { ...candidate, interviewId: interview.id };
            setCandidate(c);

            logActivity.mutate({
              data: {
                candidateId: candidate.id,
                activityType: "interview_started",
                severity: "info",
                details: "Interview session started",
              },
            });

            // Create MongoDB session document
            await createMongoSession(interview.id);

            setPhase("recording");
            startQuestion(0);
          },
          onError: () => toast({ title: "Failed to start interview", variant: "destructive" }),
        },
      );
    } catch {
      toast({ title: "Camera/microphone access denied", description: "Please allow access and try again.", variant: "destructive" });
      setLocation("/hardware-check");
    }
  }

  function startRecorder() {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : MediaRecorder.isTypeSupported("video/webm")
      ? "video/webm"
      : "video/mp4";

    try {
      const recorder = new MediaRecorder(streamRef.current, { mimeType, videoBitsPerSecond: 500_000 });
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.start(1000);
      recorderRef.current = recorder;
    } catch {
      // If MediaRecorder fails, interview continues without recording
    }
  }

  function stopRecorder(): Promise<Blob | null> {
    return new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === "inactive") { resolve(null); return; }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        resolve(blob.size > 0 ? blob : null);
      };
      recorder.stop();
    });
  }

  function startQuestion(idx: number) {
    setQuestionIndex(idx);
    setTimeLeft(QUESTION_TIME);
    setIsRecording(true);
    startRecorder();

    // Track question start time
    const now = Date.now();
    questionStartTimesRef.current[idx] = now;

    // Patch MongoDB session with question start
    const ivId = interviewIdRef.current;
    if (ivId) {
      patchMongoSession(ivId, {
        questionTimings: [{ index: idx, startedAt: new Date(now).toISOString() }],
      });
    }

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          setIsRecording(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  async function nextQuestion() {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);

    const ivId = interviewIdRef.current;
    const now = Date.now();
    const startTime = questionStartTimesRef.current[questionIndex] ?? now;
    const timeUsed = Math.round((now - startTime) / 1000);
    const hasRecording = chunksRef.current.length > 0;

    // Patch MongoDB: question completed
    if (ivId) {
      await patchMongoSession(ivId, {
        completedQuestions: questionIndex + 1,
        questionTimings: [{
          index: questionIndex,
          completedAt: new Date(now).toISOString(),
          timeUsed,
          recorded: hasRecording,
        }],
      });
    }

    await stopRecorder();
    const next = questionIndex + 1;
    if (next >= QUESTIONS.length) {
      await finishInterview();
    } else {
      setTimeout(() => startQuestion(next), 500);
    }
  }

  async function uploadRecording(): Promise<string | null> {
    if (chunksRef.current.length === 0) return null;
    try {
      const ext = "webm";
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const filename = `interview-${Date.now()}.${ext}`;
      const { uploadURL, objectPath } = await requestUploadUrl(filename, blob.size, "video/webm");

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload failed: ${xhr.status}`)));
        xhr.onerror = () => reject(new Error("Upload error"));
        xhr.open("PUT", uploadURL);
        xhr.setRequestHeader("Content-Type", "video/webm");
        xhr.send(blob);
      });

      return objectPath;
    } catch {
      return null;
    }
  }

  async function finishInterview() {
    setPhase("uploading");
    cleanup();

    const ivId = interviewIdRef.current;
    const completedAt = new Date().toISOString();
    const videoPath = await uploadRecording();

    // Update PostgreSQL interview record with video URL
    if (videoPath && ivId) {
      updateInterview.mutate({ id: ivId, data: { videoUrl: videoPath } });
    }

    // Patch MongoDB session with completion and video path
    if (ivId) {
      await patchMongoSession(ivId, {
        completedAt,
        ...(videoPath ? { videoObjectPath: videoPath } : {}),
      });
    }

    if (!ivId) { setLocation("/interview/complete"); return; }
    completeInterview.mutate(
      { id: ivId },
      {
        onSuccess: (iv) => {
          const c = candidate ? { ...candidate, interviewId: iv.id } : null;
          if (c) setCandidate(c);
          setLocation("/interview/complete");
        },
        onError: () => setLocation("/interview/complete"),
      },
    );
  }

  function cleanup() {
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function addWarning(message: string) {
    const id = ++warningIdRef.current;
    setWarnings((w) => [...w, { message, id }]);
    setViolationCount((c) => c + 1);
    setTimeout(() => setWarnings((w) => w.filter((x) => x.id !== id)), 4000);
  }

  useEffect(() => {
    if (phase !== "recording" || !candidate) return;
    const handler = () => {
      if (document.hidden) {
        addWarning("Tab switch detected — this has been logged.");
        logActivity.mutate({
          data: {
            candidateId: candidate.id,
            activityType: "tab_switch",
            severity: "warning",
            details: `Candidate switched tabs during Q${questionIndex + 1}`,
            interviewId: interviewIdRef.current ?? undefined,
            metadata: { questionIndex },
          },
        });
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, [phase, candidate, questionIndex]);

  useEffect(() => {
    if (phase !== "recording" || !candidate) return;
    const handler = () => {
      if (!document.fullscreenElement) {
        addWarning("Fullscreen exit detected — please return to fullscreen.");
        logActivity.mutate({
          data: {
            candidateId: candidate.id,
            activityType: "fullscreen_exit",
            severity: "warning",
            details: `Candidate exited fullscreen during Q${questionIndex + 1}`,
            interviewId: interviewIdRef.current ?? undefined,
            metadata: { questionIndex },
          },
        });
        document.documentElement.requestFullscreen().catch(() => {});
      }
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, [phase, candidate, questionIndex]);

  const timerPct = (timeLeft / QUESTION_TIME) * 100;
  const timerColor = timeLeft > 30 ? "#3b82f6" : timeLeft > 10 ? "#f59e0b" : "#ef4444";

  if (phase === "starting") {
    return (
      <div className="min-h-screen bg-sidebar flex items-center justify-center">
        <div className="text-center text-sidebar-foreground">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-sm">Initializing interview session...</p>
        </div>
      </div>
    );
  }

  if (phase === "uploading") {
    return (
      <div className="min-h-screen bg-sidebar flex items-center justify-center">
        <div className="text-center text-sidebar-foreground max-w-sm">
          <Upload className="w-10 h-10 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-white font-medium mb-2">Uploading your recording…</p>
          <p className="text-sm text-sidebar-foreground/50 mb-4">Please don't close this tab.</p>
          <div className="w-full bg-sidebar-border rounded-full h-1.5">
            <div
              className="bg-primary h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-xs text-sidebar-foreground/30 mt-2">{uploadProgress}%</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sidebar flex flex-col" data-testid="interview-page">
      <AnimatePresence>
        {warnings.map((w) => (
          <motion.div
            key={w.id}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-xl text-sm font-medium"
          >
            <AlertTriangle className="w-4 h-4" />
            {w.message}
          </motion.div>
        ))}
      </AnimatePresence>

      <div className="flex items-center justify-between px-6 py-3 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-white text-sm font-medium">Interview in Progress</span>
          {violationCount > 0 && (
            <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30">
              {violationCount} {violationCount === 1 ? "violation" : "violations"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xs text-sidebar-foreground/50">
            Question {questionIndex + 1} of {QUESTIONS.length}
          </div>
          <div className="flex items-center gap-1.5">
            {QUESTIONS.map((_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full transition-colors ${
                  i < questionIndex ? "bg-green-500" : i === questionIndex ? "bg-primary animate-pulse" : "bg-sidebar-border"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex gap-0">
        <div className="flex-1 flex flex-col items-center justify-center p-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={questionIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl w-full"
            >
              <div className="text-xs font-medium text-primary uppercase tracking-wider mb-4">
                Question {questionIndex + 1}
              </div>
              <h2 className="text-2xl font-bold text-white leading-snug mb-8">
                {QUESTIONS[questionIndex]}
              </h2>

              <div className="flex items-center gap-4 mb-8">
                <div className="relative w-12 h-12">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
                    <circle
                      cx="24" cy="24" r="20" fill="none"
                      stroke={timerColor}
                      strokeWidth="3"
                      strokeDasharray={`${2 * Math.PI * 20}`}
                      strokeDashoffset={`${2 * Math.PI * 20 * (1 - timerPct / 100)}`}
                      strokeLinecap="round"
                      style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs font-mono font-bold text-white">{timeLeft}</span>
                  </div>
                </div>
                <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border ${isRecording ? "bg-red-500/10 border-red-500/30 text-red-400" : "bg-muted/20 border-sidebar-border text-sidebar-foreground/50"}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${isRecording ? "bg-red-500 animate-pulse" : "bg-muted-foreground/30"}`} />
                  {isRecording ? "Recording" : "Paused"}
                </div>
              </div>

              <Button
                onClick={nextQuestion}
                className="bg-primary hover:bg-primary/90 text-white gap-2"
                data-testid="button-next-question"
              >
                {questionIndex < QUESTIONS.length - 1 ? (
                  <>Next Question <ChevronRight className="w-4 h-4" /></>
                ) : (
                  "Finish Interview"
                )}
              </Button>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="w-80 border-l border-sidebar-border flex flex-col">
          <div className="p-4 border-b border-sidebar-border">
            <div className="text-xs font-medium text-sidebar-foreground/50 uppercase tracking-wider">Your Camera</div>
          </div>
          <div className="relative bg-black flex-1 max-h-60">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
              data-testid="webcam-preview"
            />
            <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-white/70" />
              <Mic className="w-3.5 h-3.5 text-white/70" />
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="text-xs text-sidebar-foreground/50">{candidate?.name}</div>
            <div className="space-y-1.5">
              {QUESTIONS.map((_, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-2 text-xs px-2 py-1.5 rounded transition-colors ${
                    i === questionIndex ? "bg-primary/10 text-primary" : i < questionIndex ? "text-green-400" : "text-sidebar-foreground/30"
                  }`}
                >
                  <div className={`w-1 h-1 rounded-full ${i === questionIndex ? "bg-primary" : i < questionIndex ? "bg-green-400" : "bg-sidebar-foreground/20"}`} />
                  Q{i + 1}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
