"use client";

import Image from "next/image";
import { Check, Shuffle } from "lucide-react";
import type { BarberWithSchedule } from "@/lib/data/catalog";
import { DAY_NAMES, DAY_ORDER } from "@/lib/settings";
import { cn, formatTime, initials } from "@/lib/utils";

export function workingDays(barber: BarberWithSchedule): string {
  const days = DAY_ORDER.filter((d) => barber.schedules.some((s) => s.day_of_week === d && s.is_available));
  if (days.length === 0) return "Schedule not yet published";
  return days.map((d) => DAY_NAMES[d].slice(0, 3)).join(" · ");
}

export function BarberSelector({
  barbers,
  value,
  onChange,
}: {
  barbers: BarberWithSchedule[];
  value: string | "any" | null;
  onChange: (v: string | "any") => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Option selected={value === "any"} onClick={() => onChange("any")}>
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-green text-ivory">
          <Shuffle className="size-5" strokeWidth={1.5} />
        </span>
        <span className="min-w-0">
          <span className="block font-serif text-xl text-charcoal">Next available barber</span>
          <span className="block text-sm text-muted">We’ll match you with the first free barber.</span>
        </span>
      </Option>

      {barbers.map((b) => {
        const today = b.schedules.find((s) => s.is_available);
        return (
          <Option key={b.id} selected={value === b.id} onClick={() => onChange(b.id)}>
            <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-beige">
              {b.photo_url ? (
                <Image src={b.photo_url} alt="" fill sizes="56px" className="object-cover" />
              ) : (
                <span className="flex h-full items-center justify-center font-serif text-xl text-green">{initials(b.name)}</span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block font-serif text-xl text-charcoal">{b.name}</span>
              {b.specialization && <span className="block truncate text-xs font-semibold uppercase tracking-[0.14em] text-green">{b.specialization}</span>}
              <span className="mt-1 block text-xs text-muted">
                {workingDays(b)}
                {today && ` · ${formatTime(today.start_time)}–${formatTime(today.end_time)}`}
              </span>
            </span>
          </Option>
        );
      })}
    </div>
  );
}

function Option({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "relative flex items-center gap-4 rounded-[var(--radius-md)] border p-4 text-left transition-colors",
        selected ? "border-green bg-green/[0.04]" : "border-beige-deep bg-surface hover:border-green/50",
      )}
    >
      {children}
      {selected && (
        <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-green text-ivory">
          <Check className="size-3.5" />
        </span>
      )}
    </button>
  );
}
