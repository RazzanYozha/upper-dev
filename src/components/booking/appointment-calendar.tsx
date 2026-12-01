"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function parts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}
function iso(y: number, m: number, d: number) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function dayOfWeek(isoDate: string) {
  const { y, m, d } = parts(isoDate);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Month calendar. Dates outside [today, today + maxAdvanceDays] and weekdays that
 * are closed / have no working barber are disabled. Dates are business-local (WIB).
 */
export function AppointmentCalendar({
  today,
  maxAdvanceDays,
  value,
  onChange,
  isDayOpen,
}: {
  today: string;
  maxAdvanceDays: number;
  value: string | null;
  onChange: (date: string) => void;
  isDayOpen: (dow: number) => boolean;
}) {
  const last = addDays(today, maxAdvanceDays);
  const start = parts(value ?? today);
  const [view, setView] = useState({ y: start.y, m: start.m });

  const first = iso(view.y, view.m, 1);
  const daysInMonth = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
  const leading = (dayOfWeek(first) + 6) % 7; // Monday-first grid
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(view.y, view.m - 1, 1)));

  const todayParts = parts(today);
  const lastParts = parts(last);
  const canPrev = view.y > todayParts.y || (view.y === todayParts.y && view.m > todayParts.m);
  const canNext = view.y < lastParts.y || (view.y === lastParts.y && view.m < lastParts.m);

  const shift = (delta: number) => {
    const m0 = view.m - 1 + delta;
    setView({ y: view.y + Math.floor(m0 / 12), m: ((m0 % 12) + 12) % 12 + 1 });
  };

  return (
    <div className="rounded-[var(--radius-md)] border border-beige-deep bg-surface p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-serif text-2xl text-charcoal">{monthLabel}</p>
        <div className="flex gap-1">
          <button type="button" onClick={() => shift(-1)} disabled={!canPrev} className="flex size-10 items-center justify-center rounded-full hover:bg-beige disabled:opacity-30" aria-label="Previous month">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => shift(1)} disabled={!canNext} className="flex size-10 items-center justify-center rounded-full hover:bg-beige disabled:opacity-30" aria-label="Next month">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label={monthLabel}>
        {WEEKDAYS.map((d) => (
          <div key={d} className="pb-2 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted" role="columnheader">
            {d}
          </div>
        ))}
        {Array.from({ length: leading }).map((_, i) => (
          <div key={`pad-${i}`} aria-hidden />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const date = iso(view.y, view.m, i + 1);
          const disabled = date < today || date > last || !isDayOpen(dayOfWeek(date));
          const selected = date === value;
          return (
            <button
              key={date}
              type="button"
              role="gridcell"
              disabled={disabled}
              aria-selected={selected}
              aria-label={new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))}
              onClick={() => onChange(date)}
              className={cn(
                "relative mx-auto flex aspect-square w-full max-w-12 items-center justify-center rounded-full text-sm transition-colors",
                selected && "bg-green font-semibold text-ivory",
                !selected && !disabled && "text-charcoal hover:bg-beige",
                disabled && "cursor-not-allowed text-charcoal/25",
                date === today && !selected && "font-semibold underline decoration-green underline-offset-4",
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
