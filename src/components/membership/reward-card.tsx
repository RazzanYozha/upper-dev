import type { ReactNode } from "react";
import { Gift } from "lucide-react";
import type { Reward } from "@/lib/types";
import { cn } from "@/lib/utils";

export function RewardCard({ reward, action, dim }: { reward: Reward; action?: ReactNode; dim?: boolean }) {
  return (
    <div className={cn("flex h-full flex-col rounded-[var(--radius-md)] border border-beige bg-surface p-6", dim && "opacity-70")}>
      <div className="flex items-start justify-between gap-4">
        <span className="flex size-10 items-center justify-center rounded-full bg-green/10 text-green">
          <Gift className="size-[18px]" strokeWidth={1.5} />
        </span>
        <p className="text-right">
          <span className="block font-sans text-2xl font-semibold text-green tabular-nums">{reward.required_points.toLocaleString("id-ID")}</span>
          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted">points</span>
        </p>
      </div>
      <h3 className="mt-5 font-serif text-2xl text-charcoal">{reward.name}</h3>
      {reward.description && <p className="mt-2 text-sm leading-relaxed text-muted">{reward.description}</p>}
      {action && <div className="mt-auto pt-6">{action}</div>}
    </div>
  );
}
