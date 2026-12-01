"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, CameraOff, Check, Eye, Info, Loader2, RefreshCw, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { HAIR_SWATCHES } from "@/components/services/model-constants";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, Notice } from "@/components/ui/primitives";
import { CATEGORY_META } from "@/config/site";
import {
  FACE_SHAPES_ORDER,
  GUIDANCE_TEXT,
  LM,
  checkPose,
  classifyFace,
  measureFace,
  smoothMetrics,
  topShape,
  type FaceMetrics,
  type GuidanceIssue,
  type ShapeScores,
} from "@/lib/face/face-shape";
import { featherMask, recolorHair, resizeMask } from "@/lib/face/hair-color";
import type { Hairstyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FaceShapeIllustration, HairstyleCard } from "./cards";
import { FACE_SHAPES } from "./face-shapes";

type Phase = "consent" | "starting" | "live" | "processing" | "result" | "error";

interface LiveReading {
  detected: boolean;
  issues: GuidanceIssue[];
  scores: ShapeScores | null;
}

interface Capture {
  original: ImageData;
  mask: Float32Array | null;
  width: number;
  height: number;
  scores: ShapeScores;
  metrics: FaceMetrics;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CREAM = "247, 247, 229";
const MAX_CAPTURE_SIDE = 1080;

function cameraErrorMessage(err: unknown): string {
  const name = (err as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError") return "Camera access was blocked. Allow camera access in your browser settings and try again.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError") return "The camera is being used by another app. Close it and try again.";
  return "We couldn’t start the live analysis on this device. Please try again or use the demo.";
}

/**
 * Live AI Studio. Face tracking (MediaPipe Face Landmarker) and hair segmentation run
 * entirely in the browser; the camera stream and captured photo never leave the
 * device and are discarded when the page is closed.
 */
export function LiveStudio({ hairstyles, onUseDemo }: { hairstyles: Hairstyle[]; onUseDemo: () => void }) {
  const [phase, setPhase] = useState<Phase>("consent");
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<LiveReading>({ detected: false, issues: ["no-face"], scores: null });
  const [aspect, setAspect] = useState(3 / 4);
  const [capture, setCapture] = useState<Capture | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const metricsRef = useRef<FaceMetrics | null>(null);
  const readingRef = useRef<LiveReading>(reading);
  const darkRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  /* ------------------------------------------------------------ start */
  async function start() {
    setError(null);
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setError("The camera only works over a secure (https) connection.");
      setPhase("error");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser does not support camera access.");
      setPhase("error");
      return;
    }
    setPhase("starting");
    metricsRef.current = null;
    try {
      const vision = await import("@/lib/face/vision");
      const [stream, landmarker, connections] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }),
        vision.getFaceLandmarker(),
        vision.getFaceOvalConnections(),
      ]);
      // Warm the hair model in the background so the result appears quickly after capture.
      void vision.getHairSegmenter().catch(() => undefined);

      streamRef.current = stream;
      // The live view mounts after the previous screen's exit animation; wait for it.
      const video = await waitFor(() => videoRef.current);
      if (!video) throw new Error("VIDEO_UNAVAILABLE");
      video.srcObject = stream;
      await video.play();
      setAspect(video.videoWidth / video.videoHeight || 4 / 3);
      setPhase("live");

      const overlay = overlayRef.current!;
      const ctx = overlay.getContext("2d")!;
      const probe = document.createElement("canvas");
      probe.width = probe.height = 24;
      const probeCtx = probe.getContext("2d", { willReadFrequently: true })!;
      let lastProbe = 0;
      let lastUi = 0;
      let lastVideoTime = -1;

      const loop = (now: number) => {
        rafRef.current = requestAnimationFrame(loop);
        if (!video.videoWidth || video.currentTime === lastVideoTime) return;
        lastVideoTime = video.currentTime;
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (overlay.width !== w) overlay.width = w;
        if (overlay.height !== h) overlay.height = h;

        if (now - lastProbe > 600) {
          lastProbe = now;
          probeCtx.drawImage(video, 0, 0, 24, 24);
          const px = probeCtx.getImageData(0, 0, 24, 24).data;
          let luma = 0;
          for (let i = 0; i < px.length; i += 4) luma += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
          darkRef.current = luma / (px.length / 4) < 55;
        }

        const result = landmarker.detectForVideo(video, now);
        const lms = result.faceLandmarks?.[0];
        ctx.clearRect(0, 0, w, h);

        if (!lms) {
          readingRef.current = { detected: false, issues: ["no-face"], scores: readingRef.current.scores };
        } else {
          drawOverlay(ctx, lms, connections, w, h);
          const m = measureFace(lms, w, h);
          if (m) metricsRef.current = smoothMetrics(metricsRef.current, m);
          const issues = checkPose(lms, w / h);
          if (darkRef.current) issues.push("dark");
          readingRef.current = {
            detected: true,
            issues,
            scores: metricsRef.current ? classifyFace(metricsRef.current) : null,
          };
        }
        if (now - lastUi > 180) {
          lastUi = now;
          setReading(readingRef.current);
        }
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      stopCamera();
      setError(cameraErrorMessage(err));
      setPhase("error");
    }
  }

  /* ------------------------------------------------------------ capture */
  async function takePhoto() {
    const video = videoRef.current;
    const metrics = metricsRef.current;
    if (!video || !metrics) return;
    const scale = Math.min(1, MAX_CAPTURE_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    // Mirror so the photo matches what the customer saw in the preview.
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const original = ctx.getImageData(0, 0, w, h);
    const scores = classifyFace(metrics);

    stopCamera();
    setPhase("processing");

    let mask: Float32Array | null = null;
    try {
      const { segmentHair } = await import("@/lib/face/vision");
      const seg = await segmentHair(canvas);
      if (seg) mask = featherMask(resizeMask(seg.mask, seg.width, seg.height, w, h), w, h, Math.max(2, Math.round(w / 320)));
    } catch {
      mask = null;
    }
    setCapture({ original, mask, width: w, height: h, scores, metrics });
    setPhase("result");
  }

  function retake() {
    setCapture(null);
    void start();
  }

  const live = reading.scores ? topShape(reading.scores) : null;
  const sizeOk = reading.detected && !reading.issues.includes("too-far") && !reading.issues.includes("too-close");
  const allGood = reading.detected && reading.issues.length === 0;

  return (
    <div id="ai-studio" className="scroll-mt-24">
      <AnimatePresence mode="wait">
        {phase === "consent" && (
          <motion.div key="consent" {...fade} className="grid items-center gap-12 lg:grid-cols-2">
            <div className="space-y-6">
              <Badge tone="green">Live · on your device</Badge>
              <h2 className="display-md text-charcoal">Your face, analysed live.</h2>
              <p className="lede">
                Turn on your camera and AI Studio maps your facial proportions in real time to estimate your face shape.
                Capture a photo to try new hair colours on yourself and see styles recommended for your shape.
              </p>
              <ul className="space-y-3 text-sm text-charcoal">
                <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-green" /> Everything runs in your browser. Your camera feed and photo are never uploaded or stored.</li>
                <li className="flex gap-3"><Sun className="mt-0.5 size-4 shrink-0 text-green" /> Best results: soft, even light, hair away from your forehead, looking straight ahead.</li>
                <li className="flex gap-3"><Info className="mt-0.5 size-4 shrink-0 text-green" /> Face shape is an estimate from proportions — your barber will confirm the best cut.</li>
              </ul>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button size="lg" onClick={start}>
                  <Camera className="size-4" /> Allow camera &amp; start
                </Button>
                <Button size="lg" variant="ghost" onClick={onUseDemo}>
                  View demo instead
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-3">
              {FACE_SHAPES_ORDER.map((s, i) => (
                <div key={s} className={cn("flex flex-col items-center gap-2 rounded-[var(--radius-sm)] bg-surface py-6 text-green", i % 2 === 1 && "mt-8")}>
                  <FaceShapeIllustration shape={s} className="h-20 w-auto" />
                  <span className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted">{FACE_SHAPES[s].label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {(phase === "starting" || phase === "live") && (
          <motion.div key="live" {...fade} className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
            <div>
              <div
                className="relative mx-auto w-full overflow-hidden rounded-[18px] bg-ivory-dim shadow-[var(--shadow-lift)]"
                style={{ aspectRatio: String(aspect), maxWidth: `calc(72vh * ${aspect})` }}
              >
                <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
                <canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100" aria-hidden />
                {/* Framing guide */}
                <div
                  className={cn(
                    "pointer-events-none absolute left-1/2 top-[48%] h-[68%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed transition-colors duration-300",
                    allGood ? "border-[#9be3b4]/80" : "border-charcoal/45",
                  )}
                  style={{ aspectRatio: "0.74" }}
                  aria-hidden
                />
                <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-charcoal">
                  <span className="flex items-center gap-1.5 rounded-full bg-ivory/70 px-2.5 py-1 backdrop-blur">
                    <span className={cn("size-1.5 rounded-full", reading.detected ? "animate-pulse bg-[#9be3b4]" : "bg-charcoal/50")} />
                    {phase === "starting" ? "Starting camera" : reading.detected ? "Face detected" : "Searching"}
                  </span>
                  <span className="rounded-full bg-ivory/70 px-2.5 py-1 backdrop-blur">On-device</span>
                </div>
                {phase === "starting" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ivory-dim/80 text-sm text-charcoal">
                    <Loader2 className="size-6 animate-spin" />
                    Loading face analysis…
                  </div>
                )}
                {phase === "live" && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ivory-dim/90 to-transparent p-5 pt-14 text-center text-sm text-charcoal" aria-live="polite">
                    {reading.issues.length ? GUIDANCE_TEXT[reading.issues[0]] : "Perfect — hold still and capture"}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <p className="eyebrow text-muted">Live face shape</p>
                <p className="mt-2 font-serif text-5xl text-charcoal">{live && reading.detected ? FACE_SHAPES[live.shape].label : "—"}</p>
                <p className="mt-1 text-xs text-muted">Estimate · updates as you hold still</p>
              </div>
              <ScoreBars scores={reading.scores} highlight={live?.shape} />
              <ul className="space-y-2 text-sm">
                {(["no-face", "too-far", "turn", "tilt", "dark"] as GuidanceIssue[]).map((key) => {
                  const bad =
                    key === "too-far"
                      ? reading.issues.includes("too-far") || reading.issues.includes("too-close")
                      : key === "turn"
                        ? reading.issues.includes("turn") || reading.issues.includes("off-center")
                        : reading.issues.includes(key);
                  const label = { "no-face": "Face in frame", "too-far": "Good distance", turn: "Facing forward", tilt: "Head level", dark: "Enough light" }[key as "no-face"];
                  return (
                    <li key={key} className={cn("flex items-center gap-2.5", bad ? "text-muted" : "text-charcoal")}>
                      <span className={cn("flex size-5 items-center justify-center rounded-full border", bad ? "border-charcoal/30" : "border-green bg-green text-ivory")}>
                        {!bad && <Check className="size-3" />}
                      </span>
                      {label}
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-col gap-3 border-t border-beige pt-6 sm:flex-row">
                <Button size="lg" onClick={takePhoto} disabled={phase !== "live" || !sizeOk || !reading.scores}>
                  <Camera className="size-4" /> Capture
                </Button>
                <Button
                  size="lg"
                  variant="ghost"
                  onClick={() => {
                    stopCamera();
                    setPhase("consent");
                  }}
                >
                  <CameraOff className="size-4" /> Stop camera
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {phase === "processing" && (
          <motion.div key="processing" {...fade} className="flex flex-col items-center gap-4 py-24 text-center">
            <Loader2 className="size-8 animate-spin text-green" />
            <p className="font-serif text-3xl text-charcoal">Preparing your look…</p>
            <p className="text-sm text-muted">Detecting your hair on-device. The camera is now off.</p>
          </motion.div>
        )}

        {phase === "result" && capture && <Result key="result" capture={capture} hairstyles={hairstyles} onRetake={retake} />}

        {phase === "error" && (
          <motion.div key="error" {...fade} className="mx-auto max-w-xl space-y-6 py-12 text-center">
            <CameraOff className="mx-auto size-10 text-green" strokeWidth={1.4} />
            <p className="font-serif text-3xl text-charcoal">Live analysis unavailable</p>
            <p className="text-muted">{error}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={start}>
                <RefreshCw className="size-4" /> Try again
              </Button>
              <Button variant="outline" onClick={onUseDemo}>
                View demo instead
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

async function waitFor<T>(get: () => T | null, timeoutMs = 3000): Promise<T | null> {
  const started = performance.now();
  while (performance.now() - started < timeoutMs) {
    const value = get();
    if (value) return value;
    await new Promise((r) => setTimeout(r, 30));
  }
  return get();
}

const fade = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
};

/* ------------------------------------------------------------ overlay drawing */
function drawOverlay(
  ctx: CanvasRenderingContext2D,
  lms: Array<{ x: number; y: number }>,
  connections: Array<{ start: number; end: number }>,
  w: number,
  h: number,
) {
  const P = (i: number) => [lms[i].x * w, lms[i].y * h] as const;
  const unit = Math.max(1.5, w / 640);

  // Face outline
  ctx.lineWidth = 2 * unit;
  ctx.strokeStyle = `rgba(${CREAM}, 0.85)`;
  ctx.beginPath();
  for (const c of connections) {
    const [x1, y1] = P(c.start);
    const [x2, y2] = P(c.end);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();

  // Measurement lines
  ctx.setLineDash([6 * unit, 6 * unit]);
  ctx.lineWidth = 1.25 * unit;
  ctx.strokeStyle = `rgba(${CREAM}, 0.6)`;
  for (const [a, b] of [
    [LM.foreheadTop, LM.chin],
    [LM.cheekLeft, LM.cheekRight],
    [LM.jawLeft, LM.jawRight],
    [LM.foreheadLeft, LM.foreheadRight],
  ] as const) {
    const [x1, y1] = P(a);
    const [x2, y2] = P(b);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Key points
  ctx.fillStyle = `rgba(${CREAM}, 0.95)`;
  for (const i of Object.values(LM)) {
    const [x, y] = P(i);
    ctx.beginPath();
    ctx.arc(x, y, 3 * unit, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ------------------------------------------------------------ score bars */
function ScoreBars({ scores, highlight }: { scores: ShapeScores | null; highlight?: string }) {
  return (
    <div className="space-y-2.5">
      {FACE_SHAPES_ORDER.map((s) => {
        const v = scores?.[s] ?? 0;
        return (
          <div key={s} className="grid grid-cols-[72px_1fr_40px] items-center gap-3 text-xs">
            <span className={cn("font-semibold uppercase tracking-[0.12em]", s === highlight ? "text-charcoal" : "text-muted")}>{FACE_SHAPES[s].label}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-beige-deep/60">
              <span className="block h-full rounded-full bg-green transition-[width] duration-300" style={{ width: `${Math.round(v * 100)}%`, opacity: s === highlight ? 1 : 0.55 }} />
            </span>
            <span className="text-right tabular-nums text-muted">{Math.round(v * 100)}%</span>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ result */
function Result({ capture, hairstyles, onRetake }: { capture: Capture; hairstyles: Hairstyle[]; onRetake: () => void }) {
  const { shape, confidence } = topShape(capture.scores);
  const data = FACE_SHAPES[shape];
  const [tone, setTone] = useState<string | null>(null);
  const [intensity, setIntensity] = useState(0.85);
  const [comparing, setComparing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hairFound = useMemo(() => {
    if (!capture.mask) return false;
    let n = 0;
    for (let i = 0; i < capture.mask.length; i += 16) if (capture.mask[i] > 0.6) n++;
    return n > capture.mask.length / 16 / 200; // > 0.5% of pixels
  }, [capture.mask]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = capture.width;
    canvas.height = capture.height;
    const ctx = canvas.getContext("2d")!;
    const frame = requestAnimationFrame(() => {
      if (!tone || comparing || !capture.mask || !hairFound) ctx.putImageData(capture.original, 0, 0);
      else ctx.putImageData(recolorHair(capture.original, capture.mask, tone, intensity), 0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [capture, tone, intensity, comparing, hairFound]);

  const recommendations = useMemo(() => {
    const matches = hairstyles.filter((h) => h.face_shapes.includes(shape));
    return (matches.length >= 3 ? matches : hairstyles).slice(0, 5);
  }, [hairstyles, shape]);
  const selected = recommendations.find((r) => r.id === selectedId) ?? recommendations[0] ?? null;
  const toneName = HAIR_SWATCHES.find((s) => s.value === tone)?.name;

  const bookingHref = selected
    ? `/booking?category=${tone && selected.service_category === "haircut" ? "haircut" : selected.service_category}${UUID.test(selected.id) ? `&hairstyle=${selected.id}` : ""}&look=${encodeURIComponent(selected.name + (toneName ? ` · ${toneName} tone` : ""))}`
    : `/booking${tone ? "?category=coloring" : ""}`;

  return (
    <motion.div {...fade} className="space-y-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
        {/* Photo + colour try-on */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-[18px] bg-ivory-dim shadow-[var(--shadow-lift)]">
            <canvas ref={canvasRef} className="block h-auto w-full" aria-label="Your captured photo with hair colour preview" role="img" />
            <span className="absolute left-4 top-4 rounded-full bg-ivory/75 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-charcoal backdrop-blur">
              {comparing || !tone ? "Original" : `${toneName} preview`}
            </span>
          </div>
          {!hairFound && (
            <Notice tone="warning">We couldn’t detect your hair clearly in this photo, so colour preview is unavailable. Try a retake with your hair visible and better light.</Notice>
          )}
          <div className={cn("space-y-4", !hairFound && "pointer-events-none opacity-40")}>
            <p className="eyebrow text-muted">Try a hair colour</p>
            <div className="flex flex-wrap gap-2">
              {HAIR_SWATCHES.map((s, i) => {
                const value = i === 0 ? null : s.value;
                const active = tone === value;
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setTone(value)}
                    aria-pressed={active}
                    className={cn(
                      "flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-xs font-medium transition-colors",
                      active ? "border-green bg-surface text-charcoal" : "border-beige-deep text-charcoal-soft hover:border-charcoal/40",
                    )}
                  >
                    <span className="size-6 rounded-full ring-1 ring-black/20" style={{ background: s.value }} aria-hidden />
                    {i === 0 ? "Original" : s.name}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex flex-1 items-center gap-3 text-xs text-muted">
                Intensity
                <input
                  type="range"
                  min={0.3}
                  max={1}
                  step={0.05}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  disabled={!tone}
                  className="w-full accent-[var(--color-green)]"
                  aria-label="Colour intensity"
                />
              </label>
              <button
                type="button"
                disabled={!tone}
                onPointerDown={() => setComparing(true)}
                onPointerUp={() => setComparing(false)}
                onPointerLeave={() => setComparing(false)}
                onKeyDown={(e) => (e.key === " " || e.key === "Enter") && setComparing(true)}
                onKeyUp={() => setComparing(false)}
                className="inline-flex items-center gap-2 rounded-full border border-beige-deep px-3.5 py-2 text-xs font-semibold text-charcoal hover:border-charcoal/40 disabled:opacity-40"
              >
                <Eye className="size-3.5" /> Hold to compare
              </button>
            </div>
            <p className="text-xs text-muted">Colour preview is a visual simulation; final results depend on your hair and the service chosen.</p>
          </div>
        </div>

        {/* Face shape */}
        <div className="space-y-6">
          <div className="flex items-start gap-5">
            <span className="flex size-24 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-green text-ivory">
              <FaceShapeIllustration shape={shape} className="h-16 w-auto" />
            </span>
            <div>
              <p className="eyebrow text-muted">Your face shape (estimate)</p>
              <h2 className="display-md text-charcoal">{data.label}</h2>
              <p className="text-xs text-muted">{Math.round(confidence * 100)}% match from your proportions</p>
            </div>
          </div>
          <p className="text-charcoal-soft">{data.summary}</p>
          <ScoreBars scores={capture.scores} highlight={shape} />
          <dl className="grid grid-cols-2 gap-3 rounded-[var(--radius-md)] border border-beige bg-surface p-4 text-xs">
            <Metric label="Length ÷ width" value={capture.metrics.lengthRatio} />
            <Metric label="Jaw ÷ cheekbones" value={capture.metrics.jawRatio} />
            <Metric label="Forehead ÷ cheekbones" value={capture.metrics.foreheadRatio} />
            <Metric label="Chin ÷ cheekbones" value={capture.metrics.chinRatio} />
          </dl>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={onRetake}>
              <RefreshCw className="size-4" /> Retake
            </Button>
          </div>
          <p className="flex items-start gap-2 text-xs text-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" /> Your photo stays on this device and is discarded when you leave the page.
          </p>
        </div>
      </div>

      {/* Recommendations */}
      <section className="space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-green">For {data.label.toLowerCase()} faces</p>
            <h3 className="display-md text-charcoal">Recommended styles.</h3>
          </div>
          {selected && (
            <ButtonLink href={bookingHref} size="lg">
              <Sparkles className="size-4" /> Book this look
            </ButtonLink>
          )}
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((style) => (
            <HairstyleCard key={style.id} style={style} selected={selected?.id === style.id} onSelect={() => setSelectedId(style.id)} showPlaceholderImage={false} />
          ))}
        </div>
        {selected && (
          <p className="text-sm text-muted">
            Selected: <strong className="text-charcoal">{selected.name}</strong>
            {toneName && <> · {toneName} tone</>} · {CATEGORY_META[selected.service_category].label}.{" "}
            <Link href="/services" className="font-semibold text-green underline-offset-4 hover:underline">View prices</Link>
          </p>
        )}
      </section>
    </motion.div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums text-charcoal">{value.toFixed(2)}</dd>
    </div>
  );
}
