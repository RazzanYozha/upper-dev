"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Camera, Info, ScanFace, Sparkles } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, EmptyState, Notice } from "@/components/ui/primitives";
import { CATEGORY_META } from "@/config/site";
import type { Hairstyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FaceShapeCard, FaceShapeIllustration, HairstyleCard, HairstyleThumb } from "./cards";
import { FACE_SHAPE_ORDER, FACE_SHAPES, type FaceShape } from "./face-shapes";
import { ScannerPreview } from "./scanner-preview";
import { VirtualTryOnMockup } from "./virtual-try-on-mockup";

const STEPS = ["Introduction", "Camera", "Scanning", "Face shape", "Recommendations", "Preview", "Book"] as const;
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function AiStudio({ hairstyles }: { hairstyles: Hairstyle[] }) {
  const [step, setStep] = useState<Step>(0);
  const [progress, setProgress] = useState(0);
  const [shape, setShape] = useState<FaceShape>("oval");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const recommendations = useMemo(() => {
    const matches = hairstyles.filter((h) => h.face_shapes.includes(shape));
    return (matches.length >= 3 ? matches : hairstyles).slice(0, 5);
  }, [hairstyles, shape]);

  const selected = recommendations.find((h) => h.id === selectedId) ?? recommendations[0] ?? null;

  // Simulated scan — purely local timing, no analysis.
  useEffect(() => {
    if (step !== 2) return;
    const started = performance.now();
    const id = window.setInterval(() => {
      const p = Math.min(100, ((performance.now() - started) / 3200) * 100);
      setProgress(p);
      if (p >= 100) {
        window.clearInterval(id);
        window.setTimeout(() => setStep(3), 350);
      }
    }, 60);
    return () => window.clearInterval(id);
  }, [step]);

  const go = (next: Step) => {
    if (next === 2) setProgress(0);
    setStep(next);
    if (typeof window !== "undefined") document.getElementById("ai-studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  async function toggleSave(style: Hairstyle) {
    setSaveNotice(null);
    if (!UUID.test(style.id)) {
      setSaveNotice("Favourites become available once the studio is connected to the database.");
      return;
    }
    const isSaved = saved.has(style.id);
    const res = await fetch("/api/favorites", {
      method: isSaved ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hairstyle_id: style.id }),
    }).catch(() => null);
    if (!res) return setSaveNotice("Could not reach the server. Please try again.");
    if (res.status === 401) return setSaveNotice("signin");
    if (!res.ok) return setSaveNotice("Could not update favourites. Please try again.");
    setSaved((prev) => {
      const next = new Set(prev);
      if (isSaved) next.delete(style.id);
      else next.add(style.id);
      return next;
    });
  }

  const bookingHref = selected
    ? `/booking?category=${selected.service_category}${UUID.test(selected.id) ? `&hairstyle=${selected.id}` : ""}&look=${encodeURIComponent(selected.name)}`
    : "/booking";

  return (
    <div id="ai-studio" className="scroll-mt-24">
      {/* Progress */}
      <div className="mb-10 flex items-center justify-between gap-6">
        <ol className="flex flex-1 items-center gap-1.5" aria-label="AI Studio steps">
          {STEPS.map((label, i) => (
            <li key={label} className="flex-1" aria-current={i === step ? "step" : undefined}>
              <span className={cn("block h-1 rounded-full transition-colors duration-500", i <= step ? "bg-green" : "bg-beige-deep")} />
              <span className={cn("mt-2 hidden text-[0.625rem] font-semibold uppercase tracking-[0.14em] md:block", i === step ? "text-green" : "text-muted")}>
                {label}
              </span>
            </li>
          ))}
        </ol>
        <Badge tone="outline" className="shrink-0">Prototype</Badge>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {step === 0 && (
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div className="space-y-6">
                <h2 className="display-md text-charcoal">Your structure, your style.</h2>
                <p className="lede">
                  AI Studio explores how a face-shape analysis could guide you toward hairstyles that complement your
                  features. Walk through the experience to see example results and recommendations, then book the look.
                </p>
                <ul className="space-y-3 text-sm text-charcoal">
                  {[
                    { icon: ScanFace, t: "Face-shape analysis preview" },
                    { icon: Sparkles, t: "Curated hairstyle recommendations" },
                    { icon: Camera, t: "Virtual style preview mockup" },
                  ].map(({ icon: Icon, t }) => (
                    <li key={t} className="flex items-center gap-3">
                      <Icon className="size-4 text-green" /> {t}
                    </li>
                  ))}
                </ul>
                <Button size="lg" onClick={() => go(1)}>
                  Start your style analysis
                </Button>
                <PrototypeNote />
              </div>
              <div className="grid grid-cols-5 gap-3">
                {FACE_SHAPE_ORDER.map((s, i) => (
                  <div
                    key={s}
                    className={cn("flex flex-col items-center gap-2 rounded-[var(--radius-sm)] bg-surface py-6 text-green", i % 2 === 1 && "mt-8")}
                  >
                    <FaceShapeIllustration shape={s} className="h-20 w-auto" />
                    <span className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted">{FACE_SHAPES[s].label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <ScannerPreview mode="align" />
              <div className="space-y-6">
                <h2 className="display-md text-charcoal">Line up your portrait.</h2>
                <ol className="space-y-4">
                  {["Find soft, even light facing you", "Pull hair away from your forehead", "Keep a neutral expression and look straight ahead"].map((t, i) => (
                    <li key={t} className="flex items-start gap-4">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-green/40 text-xs font-semibold text-green">{i + 1}</span>
                      <span className="pt-0.5 text-charcoal-soft">{t}</span>
                    </li>
                  ))}
                </ol>
                <Notice tone="green" title="Visual preview">
                  This prototype does not access your camera. The frame shows an illustrated example portrait.
                </Notice>
                <div className="flex flex-wrap gap-3">
                  <Button size="lg" onClick={() => go(2)}>
                    Start scan
                  </Button>
                  <Button size="lg" variant="ghost" onClick={() => go(0)}>
                    <ArrowLeft className="size-4" /> Back
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <ScannerPreview mode="scanning" progress={progress} />
              <div className="space-y-6" aria-live="polite">
                <h2 className="display-md text-charcoal">Mapping your features…</h2>
                <p className="lede">
                  {progress < 35 ? "Detecting facial outline" : progress < 70 ? "Measuring proportions" : "Matching face shape"}
                </p>
                <div className="space-y-2">
                  <div className="h-1.5 overflow-hidden rounded-full bg-beige-deep" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Scan progress">
                    <div className="h-full rounded-full bg-green transition-[width] duration-100" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-xs tabular-nums text-muted">{Math.round(progress)}% · Simulated</p>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <h2 className="display-md text-charcoal">Your face shape.</h2>
                <Badge tone="warning">Demonstration result</Badge>
              </div>
              <FaceShapeCard shape={shape} />
              <div className="space-y-3">
                <p className="text-sm text-muted">Explore other example results:</p>
                <div className="flex flex-wrap gap-2">
                  {FACE_SHAPE_ORDER.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setShape(s);
                        setSelectedId(null);
                      }}
                      aria-pressed={shape === s}
                      className={cn(
                        "rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
                        shape === s ? "border-green bg-green text-ivory" : "border-beige-deep text-charcoal hover:border-charcoal/40",
                      )}
                    >
                      {FACE_SHAPES[s].label}
                    </button>
                  ))}
                </div>
              </div>
              <StepNav onBack={() => go(1)} onNext={() => go(4)} nextLabel="See recommendations" />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="space-y-2">
                  <p className="eyebrow text-green">For {FACE_SHAPES[shape].label.toLowerCase()} faces</p>
                  <h2 className="display-md text-charcoal">Recommended styles.</h2>
                </div>
                <Badge tone="warning">Example recommendations</Badge>
              </div>
              {saveNotice && (
                <Notice tone="neutral">
                  {saveNotice === "signin" ? (
                    <>
                      <Link href="/login?next=/ai-studio" className="font-semibold text-green underline">Sign in</Link> to save styles to your favourites.
                    </>
                  ) : (
                    saveNotice
                  )}
                </Notice>
              )}
              {recommendations.length === 0 ? (
                <EmptyState icon={Sparkles} title="No reference styles yet" description="Hairstyle references will appear here once they are added." />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {recommendations.map((style) => (
                    <HairstyleCard
                      key={style.id}
                      style={style}
                      selected={selected?.id === style.id}
                      onSelect={() => setSelectedId(style.id)}
                      saved={saved.has(style.id)}
                      onSave={() => toggleSave(style)}
                    />
                  ))}
                </div>
              )}
              <StepNav onBack={() => go(3)} onNext={() => go(5)} nextLabel="Preview selected style" disabled={!selected} />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-8">
              <h2 className="display-md text-charcoal">Virtual style preview.</h2>
              <VirtualTryOnMockup styles={recommendations} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
              <StepNav onBack={() => go(4)} onNext={() => go(6)} nextLabel="Continue" disabled={!selected} />
            </div>
          )}

          {step === 6 && selected && (
            <div className="grid items-center gap-12 overflow-hidden rounded-[var(--radius-md)] bg-green p-6 text-ivory sm:p-10 lg:grid-cols-2 lg:p-14">
              <HairstyleThumb style={selected} className="aspect-[4/5] rounded-[var(--radius-md)]" />
              <div className="space-y-6">
                <p className="eyebrow text-ivory/70">Your selected look</p>
                <h2 className="display-lg">{selected.name}</h2>
                {selected.description && <p className="text-ivory/80">{selected.description}</p>}
                <dl className="grid grid-cols-2 gap-6 border-y border-ivory/20 py-5 text-sm">
                  <div>
                    <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-ivory/60">Face shape</dt>
                    <dd className="mt-1 font-serif text-2xl">{FACE_SHAPES[shape].label}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-ivory/60">Related service</dt>
                    <dd className="mt-1 font-serif text-2xl">{CATEGORY_META[selected.service_category].label}</dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-3">
                  <ButtonLink href={bookingHref} variant="light" size="lg">
                    Book this look
                  </ButtonLink>
                  <Button variant="outline-light" size="lg" onClick={() => go(5)}>
                    <ArrowLeft className="size-4" /> Back
                  </Button>
                </div>
                <p className="text-xs text-ivory/60">Your barber will confirm the right service for this look at your appointment.</p>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function StepNav({ onBack, onNext, nextLabel, disabled }: { onBack: () => void; onNext: () => void; nextLabel: string; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-beige pt-6">
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeft className="size-4" /> Back
      </Button>
      <Button onClick={onNext} disabled={disabled}>
        {nextLabel} <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}

function PrototypeNote() {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
      <Info className="mt-0.5 size-3.5 shrink-0" />
      Design prototype. No camera access, no image upload and no facial analysis — all results are demonstration data.
    </p>
  );
}
