"use client";

import { useState } from "react";
import { formatDate } from "@/lib/utils";

/**
 * Single-series bar chart (bookings per day). One hue (Heritage Green), no legend
 * — the title names the series. Thin bars with 4px rounded data-ends anchored to
 * the baseline, 2px gaps, recessive axis, per-bar hover/focus tooltip, a direct
 * label on the peak only, and a table view for accessibility.
 */
export function AnalyticsChart({ title, data }: { title: string; data: Array<{ date: string; count: number }> }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const peak = data.reduce((best, d, i) => (d.count > (data[best]?.count ?? -1) ? i : best), 0);
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <figure className="rounded-[var(--radius-md)] border border-beige bg-surface p-6">
      <figcaption className="mb-6 flex items-baseline justify-between gap-4">
        <span className="font-serif text-2xl text-charcoal">{title}</span>
        <span className="text-xs text-muted">{total} total · excludes cancelled</span>
      </figcaption>

      <div className="relative h-48" role="img" aria-label={`${title}: ${total} bookings over ${data.length} days`}>
        {/* recessive gridline at max */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-beige" aria-hidden />
        <span className="absolute -top-2.5 right-0 bg-surface pl-1 text-[0.625rem] tabular-nums text-muted" aria-hidden>{max}</span>

        <div className="absolute inset-0 flex items-end gap-[2px]">
          {data.map((d, i) => {
            const h = d.count === 0 ? 0 : Math.max(4, (d.count / max) * 100);
            const active = hover === i;
            return (
              <button
                key={d.date}
                type="button"
                className="group relative flex h-full flex-1 items-end focus-visible:outline-offset-1"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })}: ${d.count} bookings`}
              >
                <span
                  className="mx-auto block w-full max-w-7 rounded-t-[4px] bg-green transition-opacity"
                  style={{ height: `${h}%`, opacity: hover === null || active ? 1 : 0.45 }}
                />
                {i === peak && d.count > 0 && hover === null && (
                  <span className="absolute left-1/2 -translate-x-1/2 text-[0.6875rem] font-semibold tabular-nums text-charcoal" style={{ bottom: `calc(${h}% + 4px)` }}>
                    {d.count}
                  </span>
                )}
                {active && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-[var(--radius-sm)] bg-charcoal px-2.5 py-1.5 text-xs text-ivory shadow-[var(--shadow-lift)]"
                    style={{ bottom: `calc(${h}% + 8px)` }}
                  >
                    {formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })} · <strong>{d.count}</strong>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex justify-between border-t border-charcoal/20 pt-2 text-[0.625rem] text-muted" aria-hidden>
        <span>{formatDate(data[0]?.date ?? "2026-01-01", { day: "numeric", month: "short" })}</span>
        <span>{formatDate(data.at(-1)?.date ?? "2026-01-01", { day: "numeric", month: "short" })}</span>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-green">View as table</summary>
        <table className="mt-3 w-full text-left text-xs">
          <thead>
            <tr className="text-muted"><th className="py-1 font-semibold">Date</th><th className="py-1 text-right font-semibold">Bookings</th></tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.date} className="border-t border-beige">
                <td className="py-1">{formatDate(d.date)}</td>
                <td className="py-1 text-right tabular-nums">{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
