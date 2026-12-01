import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatsCard({ label, value, icon: Icon, hint, emphasis }: { label: string; value: string | number; icon: LucideIcon; hint?: string; emphasis?: boolean }) {
  return (
    <div className={cn("rounded-[var(--radius-md)] border p-5", emphasis ? "border-green bg-green text-ivory" : "border-beige bg-surface")}>
      <div className="flex items-center justify-between">
        <p className={cn("text-[0.6875rem] font-semibold uppercase tracking-[0.16em]", emphasis ? "text-ivory/70" : "text-muted")}>{label}</p>
        <Icon className={cn("size-4", emphasis ? "text-ivory/70" : "text-green")} strokeWidth={1.6} />
      </div>
      <p className={cn("mt-3 font-sans text-3xl font-semibold tabular-nums", emphasis ? "text-ivory" : "text-charcoal")}>{value}</p>
      {hint && <p className={cn("mt-1 text-xs", emphasis ? "text-ivory/70" : "text-muted")}>{hint}</p>}
    </div>
  );
}
