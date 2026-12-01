"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { ModelPhoto, type ModelRegion as PortraitRegion } from "@/components/brand/model-photo";
import { CATEGORY_META } from "@/config/site";
import type { ServiceGroup } from "@/lib/services";
import type { ServiceCategory } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ModelHotspot } from "./model-hotspot";
import { ServiceDetailPanel } from "./service-detail-panel";
import { HAIR_SWATCHES, type TextureOption } from "./model-constants";

const REGION_TO_CATEGORY: Record<PortraitRegion, ServiceCategory> = {
  hair: "haircut",
  beard: "grooming",
  color: "coloring",
  texture: "texture",
};

const REGIONS: Array<{ region: PortraitRegion; x: string; y: string; label: string }> = [
  { region: "hair", x: "50%", y: "10%", label: "Hair" },
  { region: "color", x: "74%", y: "21%", label: "Hair Color" },
  { region: "texture", x: "25%", y: "23%", label: "Hair Texture" },
  { region: "beard", x: "50%", y: "56%", label: "Beard" },
];

/** Zoom framing per region (transform-origin + scale). */
const ZOOM: Record<PortraitRegion, { scale: number; origin: string }> = {
  hair: { scale: 1.4, origin: "50% 18%" },
  color: { scale: 1.4, origin: "50% 18%" },
  texture: { scale: 1.4, origin: "50% 18%" },
  beard: { scale: 1.55, origin: "50% 52%" },
};

/**
 * Interactive grooming model. Selecting a region zooms the portrait, highlights the
 * area with a soft, approximate overlay and reveals the related services. Hotspots are touch-friendly
 * buttons; a category selector provides the same control without relying on hover.
 */
export function InteractiveModel({
  groups,
  variant = "full",
  initialRegion = null,
}: {
  groups: Record<ServiceCategory, ServiceGroup[]>;
  variant?: "full" | "compact";
  initialRegion?: PortraitRegion | null;
}) {
  const [region, setRegion] = useState<PortraitRegion | null>(initialRegion);
  const [hairColor, setHairColor] = useState<string>(HAIR_SWATCHES[0].value);
  const [texture, setTexture] = useState<TextureOption>("natural");
  const reduce = useReducedMotion();

  const select = (next: PortraitRegion | null) => {
    setRegion(next);
    if (next !== "color") setHairColor(HAIR_SWATCHES[0].value);
    if (next !== "texture") setTexture("natural");
  };

  const zoom = region ? ZOOM[region] : { scale: 1, origin: "50% 50%" };
  const category = region ? REGION_TO_CATEGORY[region] : null;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
      {/* Model */}
      <div className="lg:col-span-6 lg:sticky lg:top-28">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-md)] bg-beige shadow-[var(--shadow-lift)]">
          <motion.div
            className="absolute inset-0"
            style={{ transformOrigin: zoom.origin }}
            animate={{ scale: zoom.scale }}
            transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <ModelPhoto active={region} hairColor={hairColor === HAIR_SWATCHES[0].value ? null : hairColor} />
          </motion.div>

          <AnimatePresence>
            {!region &&
              REGIONS.map((r, i) => (
                <ModelHotspot key={r.region} x={r.x} y={r.y} label={r.label} delay={0.08 * i} onSelect={() => select(r.region)} />
              ))}
          </AnimatePresence>

          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-charcoal/55 to-transparent p-4 pt-16">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-ivory/90">
              {region ? CATEGORY_META[REGION_TO_CATEGORY[region]].region : "Select an area to explore"}
            </p>
            {region && (
              <button
                type="button"
                onClick={() => select(null)}
                className="inline-flex items-center gap-2 rounded-full bg-ivory/90 px-3.5 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-ivory"
              >
                <RotateCcw className="size-3.5" /> Reset view
              </button>
            )}
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">Highlighted areas and colour tones are approximate visual guides, not AI detection.</p>
      </div>

      {/* Selector + detail */}
      <div className="lg:col-span-6">
        <div role="tablist" aria-label="Service area" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {REGIONS.map((r) => {
            const selected = region === r.region;
            return (
              <button
                key={r.region}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls="model-panel"
                onClick={() => select(selected ? null : r.region)}
                className={cn(
                  "flex min-h-14 flex-col items-start justify-center rounded-[var(--radius-sm)] border px-4 py-3 text-left transition-colors",
                  selected ? "border-green bg-green text-ivory" : "border-beige-deep bg-surface text-charcoal hover:border-green/60",
                )}
              >
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] opacity-70">{r.label}</span>
                <span className="font-serif text-xl leading-tight">{CATEGORY_META[REGION_TO_CATEGORY[r.region]].label}</span>
              </button>
            );
          })}
        </div>

        <div id="model-panel" role="tabpanel" className="mt-8 min-h-[22rem]">
          <AnimatePresence mode="wait">
            {category ? (
              <motion.div
                key={category}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <ServiceDetailPanel
                  category={category}
                  groups={groups[category]}
                  variant={variant}
                  hairColor={hairColor}
                  onHairColor={setHairColor}
                  texture={texture}
                  onTexture={setTexture}
                />
              </motion.div>
            ) : (
              <motion.div
                key="intro"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5 border-l border-green/30 pl-6"
              >
                <p className="font-serif text-3xl leading-tight text-charcoal">Start with what matters to you.</p>
                <p className="lede">
                  Tap the hair, beard, colour or texture on the model — or choose an area above — to see the services
                  and prices for that part of your look.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
