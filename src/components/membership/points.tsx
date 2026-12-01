import { ArrowDownRight, ArrowUpRight, Coins } from "lucide-react";
import { EmptyState } from "@/components/ui/primitives";
import type { PointTransaction } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";

export function PointsBalance({ balance, caption }: { balance: number; caption?: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-beige bg-surface p-6">
      <p className="eyebrow text-muted">Loyalty points</p>
      <p className="mt-3 font-sans text-5xl font-semibold tabular-nums text-green">{balance.toLocaleString("id-ID")}</p>
      {caption && <p className="mt-2 text-sm text-muted">{caption}</p>}
    </div>
  );
}

const TYPE_LABEL: Record<PointTransaction["type"], string> = {
  earn: "Earned",
  redeem: "Redeemed",
  adjust: "Adjustment",
  reverse: "Reversed",
};

export function TransactionHistory({ transactions, compact }: { transactions: PointTransaction[]; compact?: boolean }) {
  if (transactions.length === 0) {
    return <EmptyState icon={Coins} title="No point activity yet" description="Points appear here after a completed, paid visit." />;
  }
  return (
    <ul className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface">
      {transactions.map((t) => {
        const positive = t.points > 0;
        return (
          <li key={t.id} className={cn("flex items-center gap-4 px-5", compact ? "py-3" : "py-4")}>
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", positive ? "bg-green/10 text-green" : "bg-beige text-charcoal")}>
              {positive ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-charcoal">{t.description || TYPE_LABEL[t.type]}</p>
              <p className="text-xs text-muted">
                {TYPE_LABEL[t.type]} · {formatDateTime(t.created_at)}
              </p>
            </div>
            <span className={cn("font-semibold tabular-nums", positive ? "text-green" : "text-charcoal")}>
              {positive ? "+" : ""}
              {t.points.toLocaleString("id-ID")}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
