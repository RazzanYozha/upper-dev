"use client";

import Image from "next/image";
import { Check, Heart } from "lucide-react";
import { MODEL_PHOTO } from "@/config/media";
import { CATEGORY_META } from "@/config/site";
import type { Hairstyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FACE_SHAPES, type FaceShape } from "./face-shapes";

export function FaceShapeIllustration({ shape, className }: { shape: FaceShape; className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden>
      <path d={FACE_SHAPES[shape].path} fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M60 30v100M30 70h60" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
    </svg>
  );
}

export function FaceShapeCard({ shape }: { shape: FaceShape }) {
  const data = FACE_SHAPES[shape];
  return (
    <div className="grid gap-8 rounded-[var(--radius-md)] border border-beige bg-surface p-6 sm:grid-cols-[180px_1fr] sm:p-8">
      <div className="flex items-center justify-center rounded-[var(--radius-sm)] bg-green p-6 text-ivory">
        <FaceShapeIllustration shape={shape} className="h-40 w-auto" />
      </div>
      <div className="space-y-4">
        <p className="eyebrow text-green">Your face shape (example)</p>
        <h3 className="display-md text-charcoal">{data.label}</h3>
        <p className="text-charcoal-soft">{data.summary}</p>
        <ul className="space-y-2">
          {data.traits.map((t) => (
            <li key={t} className="flex items-start gap-3 text-sm text-charcoal">
              <Check className="mt-0.5 size-4 shrink-0 text-green" /> {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function HairstyleThumb({ style, className }: { style: Hairstyle; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-beige", className)}>
      {style.image_url ? (
        <Image src={style.image_url} alt={style.name} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
      ) : (
        <>
          <Image src={MODEL_PHOTO.src} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover object-[50%_25%]" />
          <span className="absolute bottom-2 left-2 rounded-full bg-charcoal/65 px-2 py-0.5 text-[0.5625rem] font-semibold uppercase tracking-[0.14em] text-ivory backdrop-blur">
            Style photo pending
          </span>
        </>
      )}
    </div>
  );
}

export function HairstyleCard({
  style,
  selected,
  onSelect,
  saved,
  onSave,
  showPlaceholderImage = true,
}: {
  style: Hairstyle;
  selected: boolean;
  onSelect: () => void;
  saved?: boolean;
  onSave?: () => void;
  /** When false, styles without their own photo render as text-only cards. */
  showPlaceholderImage?: boolean;
}) {
  return (
    <div
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-md)] border bg-surface transition-[border-color,box-shadow] duration-300",
        selected ? "border-green shadow-[var(--shadow-lift)]" : "border-beige hover:border-charcoal/25",
      )}
    >
      <button type="button" onClick={onSelect} className="text-left" aria-pressed={selected}>
        {(style.image_url || showPlaceholderImage) && <HairstyleThumb style={style} className="aspect-[4/3]" />}
        <div className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <h4 className="font-serif text-2xl leading-tight text-charcoal">{style.name}</h4>
            {selected && (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-green text-ivory">
                <Check className="size-3.5" />
              </span>
            )}
          </div>
          {style.description && <p className="text-sm leading-relaxed text-muted">{style.description}</p>}
          <dl className="grid grid-cols-2 gap-3 border-t border-beige pt-3 text-xs">
            <div>
              <dt className="font-semibold uppercase tracking-[0.14em] text-muted">Hair type</dt>
              <dd className="mt-1 capitalize text-charcoal">{style.hair_types.join(", ") || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-[0.14em] text-muted">Service</dt>
              <dd className="mt-1 text-charcoal">{CATEGORY_META[style.service_category].label}</dd>
            </div>
          </dl>
        </div>
      </button>
      {onSave && (
        <button
          type="button"
          onClick={onSave}
          className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full bg-ivory/90 text-charcoal shadow-[var(--shadow-soft)] transition-colors hover:text-green"
          aria-pressed={saved}
          aria-label={saved ? `Saved ${style.name} to favourites` : `Save ${style.name} to favourites`}
        >
          <Heart className={cn("size-4", saved && "fill-green text-green")} />
        </button>
      )}
    </div>
  );
}
