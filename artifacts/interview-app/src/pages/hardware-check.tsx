import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { Camera, Mic, CheckCircle, XCircle, ArrowRight, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

type CheckStatus = "idle" | "checking" | "ok" | "error";

const BAR_COUNT = 12;

export default function HardwareCheckPage() {
  const [, setLocation] = useLocation();
  const { candidate } = useAuth();
  const [cameraStatus, setCameraStatus] = useState<CheckStatus>("idle");
  const [micStatus, setMicStatus] = useState<CheckStatus>("idle");
  const [cameraError, setCameraError] = useState("");
  const [micError, setMicError] = useState("");
  const [micLevel, setMicLevel] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!candidate) { setLocation("/login"); return; }
    startChecks();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  async function startChecks() {
    setCameraStatus("checking");
    setMicStatus("checking");
    setMicLevel(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraStatus("ok");
      setMicStatus("ok");
      startMicMeter(stream);
    } catch (err: unknown) {
      const msg = (err as Error).message ?? "Permission denied";
      setCameraStatus("error");
      setMicStatus("error");
      setCameraError(msg);
      setMicError(msg);
    }
  }

  function startMicMeter(stream: MediaStream) {
    try {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      function tick() {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(avg / 80, 1));
        animFrameRef.current = requestAnimationFrame(tick);
      }
      tick();
    } catch {
      // Audio context not available; skip meter
    }
  }

  const allOk = cameraStatus === "ok" && micStatus === "ok";
  const hasError = cameraStatus === "error" || micStatus === "error";

  const StatusIcon = ({ status }: { status: CheckStatus }) => {
    if (status === "ok") return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status === "error") return <XCircle className="w-5 h-5 text-destructive" />;
    if (status === "checking") return <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />;
    return <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30" />;
  };

  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">Hardware Check</h1>
          <p className="text-sidebar-foreground/60 text-sm mt-2">
            Verify your camera and microphone before starting the interview.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Camera preview */}
          <div className="bg-card border border-card-border rounded-xl overflow-hidden">
            <div className="bg-black aspect-video relative">
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" data-testid="video-preview" />
              {cameraStatus !== "ok" && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Camera className="w-12 h-12 text-muted-foreground/30" />
                </div>
              )}
            </div>
            <div className="p-4">
              <div className="flex items-center gap-3">
                <StatusIcon status={cameraStatus} />
                <div>
                  <div className="text-sm font-medium text-foreground">Camera</div>
                  {cameraStatus === "ok" && <div className="text-xs text-green-500">Connected and working</div>}
                  {cameraStatus === "checking" && <div className="text-xs text-muted-foreground">Requesting permission...</div>}
                  {cameraStatus === "error" && <div className="text-xs text-destructive">{cameraError}</div>}
                </div>
              </div>
            </div>
          </div>

          {/* Microphone check */}
          <div className="bg-card border border-card-border rounded-xl overflow-hidden">
            <div className="bg-muted aspect-video flex items-center justify-center">
              <div className="text-center w-full px-8">
                <Mic className={`w-12 h-12 mx-auto mb-5 transition-colors ${micStatus === "ok" ? "text-primary" : "text-muted-foreground/30"}`} />
                {micStatus === "ok" && (
                  <div className="flex items-end justify-center gap-1 h-8" aria-label="Microphone level">
                    {Array.from({ length: BAR_COUNT }).map((_, i) => {
                      const threshold = i / BAR_COUNT;
                      const active = micLevel > threshold;
                      const color = i < BAR_COUNT * 0.6 ? "#22c55e" : i < BAR_COUNT * 0.85 ? "#f59e0b" : "#ef4444";
                      return (
                        <div
                          key={i}
                          className="w-1.5 rounded-sm transition-all duration-75"
                          style={{
                            height: `${30 + i * 4}%`,
                            backgroundColor: active ? color : "rgba(255,255,255,0.08)",
                          }}
                        />
                      );
                    })}
                  </div>
                )}
                {micStatus !== "ok" && (
                  <p className="text-xs text-muted-foreground/40 mt-2">No signal</p>
                )}
                {micStatus === "ok" && micLevel < 0.05 && (
                  <p className="text-xs text-muted-foreground mt-2">Speak to test your microphone</p>
                )}
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-3">
                <StatusIcon status={micStatus} />
                <div>
                  <div className="text-sm font-medium text-foreground">Microphone</div>
                  {micStatus === "ok" && <div className="text-xs text-green-500">Detected and active</div>}
                  {micStatus === "checking" && <div className="text-xs text-muted-foreground">Requesting permission...</div>}
                  {micStatus === "error" && <div className="text-xs text-destructive">{micError}</div>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {hasError && (
          <div className="mt-6 bg-destructive/10 border border-destructive/20 rounded-xl p-4 flex gap-3">
            <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div className="text-sm text-foreground">
              <div className="font-medium">Permission required</div>
              <div className="text-muted-foreground mt-1">
                Please allow camera and microphone access in your browser settings, then refresh the page.
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex gap-3 justify-end">
          {hasError ? (
            <Button onClick={startChecks} variant="outline" data-testid="button-retry">Retry Check</Button>
          ) : (
            <Button
              onClick={() => setLocation("/instructions")}
              disabled={!allOk}
              className="bg-primary hover:bg-primary/90 text-white gap-2"
              data-testid="button-continue"
            >
              Continue to Instructions <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
