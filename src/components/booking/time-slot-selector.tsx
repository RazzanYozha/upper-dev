"use client";

import { CalendarX } from "lucide-react";
import { EmptyState, Skeleton } from "@/components/ui/primitives";
import { cn, formatTime } from "@/lib/utils";

export function TimeSlotSelector({
  times,
  value,
  onChange,
  loading,
  error,
}: {
  times: string[];
  value: string | null;
  onChange: (t: string) => void;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-busy>
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </div>
    );
  }
  if (error) {
    return <EmptyState icon={CalendarX} title="Couldn’t load times" description={error} />;
  }
  if (times.length === 0) {
    return (
      <EmptyState
        icon={CalendarX}
        title="No available times"
        description="There are no open slots for this date and selection. Try another date or barber."
      />
    );
  }

  const groups = [
    { label: "Morning", items: times.filter((t) => t < "12:00") },
    { label: "Afternoon", items: times.filter((t) => t >= "12:00" && t < "17:00") },
    { label: "Evening", items: times.filter((t) => t >= "17:00") },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="mb-2 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted">{g.label}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {g.items.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChange(t)}
                aria-pressed={value === t}
                className={cn(
                  "h-12 rounded-[var(--radius-sm)] border text-sm font-semibold tabular-nums transition-colors",
                  value === t ? "border-green bg-green text-ivory" : "border-beige-deep bg-surface text-charcoal hover:border-green/60",
                )}
              >
                {formatTime(t)}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted">Times shown in WIB (Asia/Jakarta).</p>
    </div>
  );
}
