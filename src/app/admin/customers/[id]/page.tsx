import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdjustPointsForm, MembershipStatusButton } from "@/components/admin/membership-controls";
import { CustomerBookingList } from "@/components/booking/customer-booking-list";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { TransactionHistory } from "@/components/membership/points";
import { Badge } from "@/components/ui/primitives";
import { getCustomerDetail } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";
import { formatDate, formatDateTime } from "@/lib/utils";
import { uuid } from "@/lib/validation/booking";

export const metadata: Metadata = { title: "Customer" };

export default async function AdminCustomerDetailPage(props: PageProps<"/admin/customers/[id]">) {
  await requireAdmin();
  const { id } = await props.params;
  if (!uuid.safeParse(id).success) notFound();
  const detail = await getCustomerDetail(id);
  if (!detail) notFound();
  const { profile, membership, bookings, transactions, redemptions } = detail;

  return (
    <>
      <Link href="/admin/customers" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-green hover:underline">
        <ArrowLeft className="size-4" /> Customers
      </Link>
      <DashboardHeader eyebrow="Customer" title={profile.full_name || profile.email} description={`${profile.email}${profile.phone ? ` · ${profile.phone}` : ""} · Registered ${formatDate(profile.created_at)}`} />

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-[var(--radius-md)] border border-beige bg-surface p-6">
          <h2 className="mb-4 font-serif text-2xl text-charcoal">Membership</h2>
          {membership ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Member ID</dt><dd className="font-mono">{membership.member_code}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Joined</dt><dd>{formatDate(membership.joined_at)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Status</dt><dd><Badge tone={membership.status === "active" ? "green" : "danger"}>{membership.status}</Badge></dd></div>
              <div className="flex justify-between"><dt className="text-muted">Points</dt><dd className="font-semibold tabular-nums text-green">{membership.points_balance.toLocaleString("id-ID")}</dd></div>
              <div className="pt-3"><MembershipStatusButton id={membership.id} status={membership.status} /></div>
            </dl>
          ) : (
            <p className="text-sm text-muted">No membership record.</p>
          )}
        </section>
        {membership && (
          <section className="rounded-[var(--radius-md)] border border-beige bg-surface p-6 xl:col-span-2">
            <h2 className="mb-4 font-serif text-2xl text-charcoal">Adjust points</h2>
            <AdjustPointsForm membershipId={membership.id} />
          </section>
        )}
      </div>

      <section className="mt-10">
        <h2 className="mb-4 font-serif text-2xl text-charcoal">Booking history</h2>
        <CustomerBookingList bookings={bookings} />
      </section>

      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <section>
          <h2 className="mb-4 font-serif text-2xl text-charcoal">Point history</h2>
          <TransactionHistory transactions={transactions} compact />
        </section>
        <section>
          <h2 className="mb-4 font-serif text-2xl text-charcoal">Redemptions</h2>
          {redemptions.length === 0 ? (
            <p className="text-sm text-muted">No redemptions.</p>
          ) : (
            <ul className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface text-sm">
              {redemptions.map((r) => (
                <li key={r.id} className="flex justify-between gap-3 px-4 py-3">
                  <span>{r.reward_name_snapshot} · {r.points_spent} pts<br /><span className="text-xs text-muted">{formatDateTime(r.created_at)}</span></span>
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

