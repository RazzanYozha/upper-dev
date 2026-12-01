import type { Metadata } from "next";
import Link from "next/link";
import { WalletCards } from "lucide-react";
import { RedemptionActions } from "@/components/admin/membership-controls";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { getMembers, getRecentTransactions, getRedemptions } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";
import { getSettings } from "@/lib/data/catalog";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Memberships" };

export default async function AdminMembershipsPage() {
  await requireAdmin();
  const [members, transactions, redemptions, settings] = await Promise.all([getMembers(), getRecentTransactions(40), getRedemptions(), getSettings()]);
  const loyalty = settings.loyalty_rules;
  const pending = redemptions.filter((r) => r.status === "pending");

  return (
    <>
      <DashboardHeader
        eyebrow="Admin"
        title="Memberships"
        description="Balances are derived from the points ledger. To adjust a balance, open the member and record an adjustment with a reason."
      />

      <div className="mb-8 flex flex-wrap gap-2 text-sm">
        <Badge tone={loyalty.earning_enabled && loyalty.rupiah_per_point ? "green" : "warning"}>
          Earning {loyalty.earning_enabled && loyalty.rupiah_per_point ? `on · Rp${loyalty.rupiah_per_point.toLocaleString("id-ID")} = 1 pt` : "off"}
        </Badge>
        <Badge tone={loyalty.redemption_enabled ? "green" : "warning"}>Redemption {loyalty.redemption_enabled ? "on" : "off"}</Badge>
        <Link href="/admin/settings#loyalty" className="text-xs font-semibold text-green hover:underline">Configure rules</Link>
      </div>

      <section className="mb-10">
        <h2 className="mb-4 font-serif text-2xl text-charcoal">Pending redemptions</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-muted">No redemptions awaiting fulfilment.</p>
        ) : (
          <ul className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface">
            {pending.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <strong className="font-semibold">{r.reward_name_snapshot}</strong> · {r.points_spent} pts · <span className="font-mono text-xs">{r.member_code}</span>
                  <br />
                  <span className="text-xs text-muted">{formatDateTime(r.created_at)}</span>
                </span>
                <RedemptionActions id={r.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        <section>
          <h2 className="mb-4 font-serif text-2xl text-charcoal">Members</h2>
          {members.length === 0 ? (
            <EmptyState icon={WalletCards} title="No members yet" />
          ) : (
            <div className="overflow-x-auto rounded-[var(--radius-md)] border border-beige bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-beige text-[0.6875rem] uppercase tracking-[0.14em] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Member</th>
                    <th className="px-4 py-3 text-right font-semibold">Points</th>
                    <th className="px-4 py-3 font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3">
                        <Link href={`/admin/customers/${m.user_id}`} className="font-semibold hover:text-green">{m.profile?.full_name || m.profile?.email || "Member"}</Link>
                        <p className="font-mono text-xs text-muted">{m.member_code}{m.status === "suspended" ? " · suspended" : ""}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-green">{m.points_balance.toLocaleString("id-ID")}</td>
                      <td className="px-4 py-3 text-muted">{formatDate(m.joined_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 font-serif text-2xl text-charcoal">Recent point transactions</h2>
          {transactions.length === 0 ? (
            <p className="text-sm text-muted">No transactions yet.</p>
          ) : (
            <ul className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface text-sm">
              {transactions.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block truncate">{t.description}</span>
                    <span className="text-xs text-muted"><span className="font-mono">{t.member_code}</span> · {t.type} · {formatDateTime(t.created_at)}</span>
                  </span>
                  <span className={t.points > 0 ? "font-semibold tabular-nums text-green" : "font-semibold tabular-nums"}>{t.points > 0 ? "+" : ""}{t.points}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 font-serif text-2xl text-charcoal">Redemption history</h2>
        {redemptions.length === 0 ? (
          <p className="text-sm text-muted">No redemptions yet.</p>
        ) : (
          <ul className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface text-sm">
            {redemptions.map((r) => (
              <li key={r.id} className="flex justify-between gap-3 px-4 py-3">
                <span>{r.reward_name_snapshot} · {r.points_spent} pts · <span className="font-mono text-xs">{r.member_code}</span><br /><span className="text-xs text-muted">{formatDateTime(r.created_at)}</span></span>
                <Badge tone={r.status === "fulfilled" ? "green" : r.status === "cancelled" ? "danger" : "warning"}>{r.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
