"use client";

import { AnimatePresence, motion } from "motion/react";
import type { Hairstyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HairstyleThumb } from "./cards";

/**
 * Visual mockup of a virtual try-on. Switching styles swaps preview images — there
 * is no tracking, camera or AR rendering.
 */
export function VirtualTryOnMockup({
  styles,
  selectedId,
  onSelect,
}: {
  styles: Hairstyle[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const selected = styles.find((s) => s.id === selectedId) ?? styles[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center">
      <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden rounded-[18px] bg-charcoal shadow-[var(--shadow-lift)]">
        <AnimatePresence mode="wait">
          {selected && (
            <motion.div
              key={selected.id}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <HairstyleThumb style={selected} className="h-full w-full" />
            </motion.div>
          )}
        </AnimatePresence>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-ivory">
          <span className="rounded-full bg-charcoal/60 px-2.5 py-1 backdrop-blur">Virtual preview · Mockup</span>
        </div>
        {selected && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/85 to-transparent p-5 pt-16">
            <p className="font-serif text-3xl text-ivory">{selected.name}</p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <p className="eyebrow text-green">Try a style</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-3">
          {styles.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => onSelect(style.id)}
              aria-pressed={style.id === selected?.id}
              className={cn(
                "group overflow-hidden rounded-[var(--radius-sm)] border-2 text-left transition-colors",
                style.id === selected?.id ? "border-green" : "border-transparent hover:border-beige-deep",
              )}
            >
              <HairstyleThumb style={style} className="aspect-square" />
              <span className="block truncate bg-surface px-2 py-1.5 text-[0.6875rem] font-semibold text-charcoal">{style.name}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">Preview images are illustrative. Real-time try-on is not part of this prototype.</p>
      </div>
    </div>
  );
}
