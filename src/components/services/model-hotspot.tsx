"use client";

import { motion } from "motion/react";

/** A touch-friendly hotspot (44px hit area) with a calm pulse and label. */
export function ModelHotspot({
  x,
  y,
  label,
  onSelect,
  delay = 0,
}: {
  x: string;
  y: string;
  label: string;
  onSelect: () => void;
  delay?: number;
}) {
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      style={{ left: x, top: y }}
      className="group absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 focus-visible:outline-offset-4"
      aria-label={`Explore ${label}`}
    >
      <span className="relative flex size-11 items-center justify-center">
        <span className="absolute inline-flex size-6 animate-ping rounded-full bg-ivory/60 [animation-duration:2.4s]" aria-hidden />
        <span className="relative size-4 rounded-full border-2 border-ivory bg-green shadow-[0_0_0_4px_rgb(0_82_72/0.25)] transition-transform duration-300 group-hover:scale-125" />
      </span>
      <span className="pointer-events-none -ml-2 hidden whitespace-nowrap rounded-full bg-ivory/95 px-3 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-charcoal shadow-[var(--shadow-soft)] sm:inline-block">
        {label}
      </span>
    </motion.button>
  );
}
