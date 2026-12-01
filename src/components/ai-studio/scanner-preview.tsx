"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { MODEL_PHOTO } from "@/config/media";
import { cn } from "@/lib/utils";

// Positions (viewBox 100×133) matched to the model photograph.
const LANDMARKS = [
  [41, 45], [59, 45], [50, 53], [44, 63], [56, 63], [50, 66], [33, 50], [67, 50], [37, 74], [63, 74], [50, 84],
] as const;

/**
 * Camera-style frame used by the prototype. It renders an illustrated portrait —
 * it never requests camera access or processes images.
 */
export function ScannerPreview({ mode, progress = 0 }: { mode: "align" | "scanning"; progress?: number }) {
  return (
    <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-[18px] bg-charcoal shadow-[var(--shadow-lift)]">
      <Image src={MODEL_PHOTO.src} alt="Example portrait (no camera is used)" fill sizes="384px" className={cn("object-cover object-[50%_30%] transition-opacity duration-700", mode === "scanning" ? "opacity-75" : "opacity-95")} />

      {/* Corner brackets */}
      {["left-5 top-5 border-l-2 border-t-2", "right-5 top-5 border-r-2 border-t-2", "bottom-5 left-5 border-b-2 border-l-2", "bottom-5 right-5 border-b-2 border-r-2"].map((c) => (
        <span key={c} className={cn("absolute size-8 rounded-[3px] border-ivory/80", c)} aria-hidden />
      ))}

      {/* Face alignment guide */}
      <svg viewBox="0 0 100 133" className="absolute inset-0 h-full w-full" aria-hidden>
        <ellipse
          cx="50"
          cy="56"
          rx="21"
          ry="31"
          fill="none"
          stroke={mode === "scanning" ? "#F7F9E5" : "#F7F9E5"}
          strokeOpacity={mode === "scanning" ? 0.9 : 0.6}
          strokeWidth="0.6"
          strokeDasharray={mode === "align" ? "2 1.5" : undefined}
        />
        {mode === "scanning" &&
          LANDMARKS.map(([x, y], i) => (
            <motion.circle
              key={i}
              cx={x}
              cy={y}
              r="0.9"
              fill="#F7F9E5"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: progress > (i / LANDMARKS.length) * 90 ? 1 : 0, scale: 1 }}
              transition={{ duration: 0.3 }}
            />
          ))}
        {mode === "scanning" && progress > 40 && (
          <motion.path
            d="M33 50 L41 45 L50 53 L59 45 L67 50 M44 63 L50 66 L56 63 M37 74 L50 84 L63 74"
            fill="none"
            stroke="#F7F9E5"
            strokeOpacity="0.5"
            strokeWidth="0.3"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2 }}
          />
        )}
      </svg>

      {mode === "scanning" && (
        <div className="animate-scan absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-transparent via-[#F7F9E5]/30 to-transparent" aria-hidden>
          <div className="absolute inset-x-0 bottom-1/2 h-px bg-[#F7F9E5]/80" />
        </div>
      )}

      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-ivory/80">
        <span className="flex items-center gap-1.5">
          <span className={cn("size-1.5 rounded-full", mode === "scanning" ? "animate-pulse bg-[#F7F9E5]" : "bg-ivory/60")} />
          {mode === "scanning" ? "Analysing" : "Preview"}
        </span>
        <span>Prototype</span>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/80 to-transparent p-5 pt-14 text-center text-xs text-ivory/90">
        {mode === "align" ? "Position your face inside the guide · Look straight ahead" : "Hold still — mapping facial structure"}
      </div>
    </div>
  );
}
