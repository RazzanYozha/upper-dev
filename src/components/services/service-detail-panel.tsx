"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { CATEGORY_META } from "@/config/site";
import type { ServiceGroup } from "@/lib/services";
import type { ServiceCategory } from "@/lib/types";
import { cn, formatRupiah } from "@/lib/utils";
import { HAIR_SWATCHES, type TextureOption } from "./model-constants";

const TEXTURES: Array<{ value: TextureOption; label: string; note: string }> = [
  { value: "natural", label: "Natural", note: "Your hair as it is today." },
  { value: "perm", label: "Perming", note: "Adds curl, movement and fullness." },
  { value: "downperm", label: "DownPerm", note: "Keeps the sides close and controlled." },
];

export function ServiceDetailPanel({
  category,
  groups,
  variant,
  hairColor,
  onHairColor,
  texture,
  onTexture,
}: {
  category: ServiceCategory;
  groups: ServiceGroup[];
  variant: "full" | "compact";
  hairColor: string;
  onHairColor: (v: string) => void;
  texture: TextureOption;
  onTexture: (v: TextureOption) => void;
}) {
  const meta = CATEGORY_META[category];

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="eyebrow text-green">{meta.region}</p>
        <h3 className="display-md text-charcoal">{meta.label}</h3>
        <p className="lede">{meta.summary}</p>
      </div>

      {category === "coloring" && (
        <div className="space-y-3">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-muted">Explore tones (illustrative)</p>
          <div className="flex flex-wrap gap-3">
            {HAIR_SWATCHES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => onHairColor(s.value)}
                aria-pressed={hairColor === s.value}
                className={cn(
                  "flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-3.5 text-xs font-medium transition-colors",
                  hairColor === s.value ? "border-green bg-surface text-charcoal" : "border-beige-deep text-charcoal-soft hover:border-charcoal/40",
                )}
              >
                <span className="size-6 rounded-full ring-1 ring-black/10" style={{ background: s.value }} aria-hidden />
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {category === "texture" && (
        <div className="grid grid-cols-3 gap-2">
          {TEXTURES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => onTexture(t.value)}
              aria-pressed={texture === t.value}
              className={cn(
                "rounded-[var(--radius-sm)] border p-3 text-left transition-colors",
                texture === t.value ? "border-green bg-green/5" : "border-beige-deep hover:border-charcoal/30",
              )}
            >
              <span className="block text-sm font-semibold text-charcoal">{t.label}</span>
              <span className="mt-1 block text-xs leading-snug text-muted">{t.note}</span>
            </button>
          ))}
        </div>
      )}

      {groups.length === 0 ? (
        <p className="text-sm text-muted">No services are currently listed in this category.</p>
      ) : (
        <ul className="divide-y divide-beige border-y border-beige">
          {groups.map((group) => (
            <li key={group.key} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-serif text-2xl leading-tight text-charcoal">{group.name}</p>
                {variant === "full" && group.description && <p className="mt-1 text-sm text-muted">{group.description}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap gap-x-6 gap-y-2 sm:justify-end">
                {group.variants.map((v) => (
                  <Link
                    key={v.id}
                    href={`/booking?service=${encodeURIComponent(v.id)}`}
                    className="group/price text-right"
                    aria-label={`Book ${group.name}${v.target_customer !== "all" ? ` (${v.target_customer})` : ""}, ${formatRupiah(v.price)}`}
                  >
                    {v.target_customer !== "all" && (
                      <span className="block text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted">
                        {v.target_customer === "adult" ? "Adult" : "Kids"}
                      </span>
                    )}
                    <span className="font-sans text-lg font-semibold text-green transition-colors group-hover/price:text-green-deep">
                      {formatRupiah(v.price)}
                    </span>
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-3">
        <ButtonLink href={`/booking?category=${category}`}>Book {meta.label}</ButtonLink>
        {variant === "compact" && (
          <ButtonLink href={`/services#${meta.anchor}`} variant="outline">
            All {meta.label} services <ArrowRight className="size-4" />
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
