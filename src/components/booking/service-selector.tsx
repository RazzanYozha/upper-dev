"use client";

import { Check } from "lucide-react";
import { CATEGORY_META } from "@/config/site";
import type { ServiceGroup } from "@/lib/services";
import type { ServiceCategory } from "@/lib/types";
import { SERVICE_CATEGORIES } from "@/lib/types";
import { cn, formatRupiah } from "@/lib/utils";

/**
 * Multi-select service picker. Haircut groups expose Adult / Kids variants; only
 * one variant of the same haircut can be selected at a time.
 */
export function ServiceSelector({
  groups,
  selectedIds,
  onChange,
  activeCategory,
  onCategory,
}: {
  groups: Record<ServiceCategory, ServiceGroup[]>;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  activeCategory: ServiceCategory;
  onCategory: (c: ServiceCategory) => void;
}) {
  const selected = new Set(selectedIds);

  const toggleVariant = (group: ServiceGroup, id: string) => {
    const siblings = group.variants.map((v) => v.id);
    const next = selectedIds.filter((s) => !siblings.includes(s));
    onChange(selected.has(id) ? next : [...next, id]);
  };

  const countFor = (c: ServiceCategory) => groups[c].flatMap((g) => g.variants).filter((v) => selected.has(v.id)).length;

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Service category" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {SERVICE_CATEGORIES.map((c) => (
          <button
            key={c}
            role="tab"
            type="button"
            aria-selected={activeCategory === c}
            onClick={() => onCategory(c)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
              activeCategory === c ? "border-green bg-green text-ivory" : "border-beige-deep text-charcoal hover:border-charcoal/40",
            )}
          >
            {CATEGORY_META[c].label}
            {countFor(c) > 0 && (
              <span className={cn("flex size-5 items-center justify-center rounded-full text-[0.625rem]", activeCategory === c ? "bg-ivory text-green" : "bg-green text-ivory")}>
                {countFor(c)}
              </span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="space-y-3">
        {groups[activeCategory].length === 0 && <p className="text-sm text-muted">No services in this category.</p>}
        {groups[activeCategory].map((group) => {
          const groupSelected = group.variants.some((v) => selected.has(v.id));
          return (
            <div
              key={group.key}
              className={cn(
                "rounded-[var(--radius-md)] border p-5 transition-colors",
                groupSelected ? "border-green bg-green/[0.04]" : "border-beige-deep bg-surface",
              )}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-serif text-2xl leading-tight text-charcoal">{group.name}</p>
                  {group.description && <p className="mt-1 text-sm text-muted">{group.description}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  {group.variants.map((v) => {
                    const isOn = selected.has(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => toggleVariant(group, v.id)}
                        aria-pressed={isOn}
                        className={cn(
                          "flex min-w-28 items-center justify-between gap-3 rounded-[var(--radius-sm)] border px-3.5 py-2.5 text-left transition-colors",
                          isOn ? "border-green bg-green text-ivory" : "border-beige-deep bg-ivory text-charcoal hover:border-green/60",
                        )}
                      >
                        <span>
                          {v.target_customer !== "all" && (
                            <span className="block text-[0.5625rem] font-semibold uppercase tracking-[0.18em] opacity-75">
                              {v.target_customer === "adult" ? "Adult" : "Kids"}
                            </span>
                          )}
                          <span className="text-sm font-semibold">{formatRupiah(v.price)}</span>
                        </span>
                        <span className={cn("flex size-5 items-center justify-center rounded-full border", isOn ? "border-ivory bg-ivory text-green" : "border-beige-deep")}>
                          {isOn && <Check className="size-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
