import type { Metadata } from "next";
import { Gift } from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { MembershipCard } from "@/components/membership/membership-card";
import { PointsBalance, TransactionHistory } from "@/components/membership/points";
import { RedeemButton } from "@/components/membership/redeem-button";
import { RewardCard } from "@/components/membership/reward-card";
import { Badge, EmptyState, Notice } from "@/components/ui/primitives";
import { getMyMembership, getMyPointTransactions, getMyRedemptions } from "@/lib/data/account";
import { requireUser } from "@/lib/data/auth";
import { getActiveRewards, getSettings } from "@/lib/data/catalog";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Be Uppermate" };

export default async function AccountMembershipPage() {
  const user = await requireUser("/account/membership");
  const [membership, transactions, redemptions, rewards, settings] = await Promise.all([
    getMyMembership(),
    getMyPointTransactions(100),
    getMyRedemptions(),
    getActiveRewards(),
    getSettings(),
  ]);
  const loyalty = settings.loyalty_rules;
  const balance = membership?.points_balance ?? 0;

  return (
    <>
      <DashboardHeader eyebrow="Be Uppermate" title="Your Uppermate membership" />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          {membership && (
            <MembershipCard name={user.profile?.full_name || user.email} memberCode={membership.member_code} since={membership.joined_at} status={membership.status} />
          )}
        </div>
        <div className="grid gap-6 sm:grid-cols-2 xl:col-span-7">
          <PointsBalance balance={balance} caption="Available balance" />
          <div className="rounded-[var(--radius-md)] border border-beige bg-surface p-6 text-sm">
            <p className="eyebrow text-muted">Membership details</p>
            <dl className="mt-4 space-y-2">
              <div className="flex justify-between gap-3"><dt className="text-muted">Member ID</dt><dd className="font-semibold tracking-wider">{membership?.member_code ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Member since</dt><dd>{membership ? formatDate(membership.joined_at) : "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd className="capitalize">{membership?.status ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Plan</dt><dd>Free</dd></div>
            </dl>
          </div>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="mb-5 font-serif text-3xl text-charcoal">How points work</h2>
        {loyalty.rules_text ? (
          <p className="max-w-3xl whitespace-pre-line text-charcoal-soft">{loyalty.rules_text}</p>
        ) : (
          <Notice tone="neutral">
            The earning and redemption rules are being finalised and will be published here. Points are only added after a visit is completed and paid.
          </Notice>
        )}
      </section>

      <section className="mt-14">
        <h2 className="mb-5 font-serif text-3xl text-charcoal">Rewards</h2>
        {rewards.length === 0 ? (
          <EmptyState icon={Gift} title="No rewards available yet" description="Member rewards will appear here once they are published." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {rewards.map((r) => {
              const affordable = balance >= r.required_points;
              const reason = !loyalty.redemption_enabled
                ? "Redemption opens soon."
                : !affordable
                  ? `${(r.required_points - balance).toLocaleString("id-ID")} more points needed.`
                  : undefined;
              return (
                <RewardCard
                  key={r.id}
                  reward={r}
                  dim={!affordable}
                  action={<RedeemButton rewardId={r.id} disabled={!loyalty.redemption_enabled || !affordable || membership?.status !== "active"} reason={reason} />}
                />
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-14 grid gap-10 xl:grid-cols-2">
        <section>
          <h2 className="mb-5 font-serif text-3xl text-charcoal">Point transactions</h2>
          <TransactionHistory transactions={transactions} />
        </section>
        <section>
          <h2 className="mb-5 font-serif text-3xl text-charcoal">Redemption history</h2>
          {redemptions.length === 0 ? (
            <EmptyState icon={Gift} title="No redemptions yet" />
          ) : (
            <ul className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface">
              {redemptions.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="text-sm font-medium text-charcoal">{r.reward_name_snapshot}</p>
                    <p className="text-xs text-muted">{formatDateTime(r.created_at)} · {r.points_spent.toLocaleString("id-ID")} pts</p>
                  </div>
                  <Badge tone={r.status === "fulfilled" ? "green" : r.status === "cancelled" ? "danger" : "warning"}>{r.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
