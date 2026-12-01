import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, CalendarClock, CalendarDays, CheckCheck, Hourglass, Wallet } from "lucide-react";
import { AnalyticsChart } from "@/components/admin/analytics-chart";
import { StatsCard } from "@/components/admin/stats-card";
import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/ui/primitives";
import { getAdminStats, getAuditLogs, getTodaysBookings } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";
import { formatDateTime, formatRupiah, formatTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [stats, today, logs] = await Promise.all([getAdminStats(), getTodaysBookings(), getAuditLogs(8)]);

  return (
    <>
      <DashboardHeader eyebrow="Admin" title="Overview" description="Live figures from the bookings database." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatsCard label="Total bookings" value={stats.total} icon={CalendarDays} />
        <StatsCard label="Today" value={stats.today} icon={CalendarClock} hint="Excluding cancelled" />
        <StatsCard label="Pending" value={stats.pending} icon={Hourglass} />
        <StatsCard label="Confirmed" value={stats.confirmed} icon={CalendarCheck} />
        <StatsCard label="Completed" value={stats.completed} icon={CheckCheck} />
        <StatsCard label="Revenue" value={formatRupiah(stats.revenue)} icon={Wallet} hint="Completed & paid" emphasis />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <AnalyticsChart title="Bookings per day · last 14 days" data={stats.daily} />
        </div>
        <section className="rounded-[var(--radius-md)] border border-beige bg-surface p-6 xl:col-span-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-serif text-2xl text-charcoal">Today’s schedule</h2>
            <Link href="/admin/bookings" className="text-sm font-semibold text-green hover:underline">All bookings</Link>
          </div>
          {today.length === 0 ? (
            <EmptyState title="No appointments today" className="py-10" />
          ) : (
            <ul className="divide-y divide-beige">
              {today.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-charcoal">{formatTime(b.start_time)} · {b.customer_name}</p>
                    <p className="truncate text-xs text-muted">{b.barber?.name} · {b.booking_items.map((i) => i.service_name_snapshot).join(", ")}</p>
                  </div>
                  <BookingStatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-8 rounded-[var(--radius-md)] border border-beige bg-surface p-6">
        <h2 className="mb-4 font-serif text-2xl text-charcoal">Recent admin activity</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-muted">No admin activity recorded yet.</p>
        ) : (
          <ul className="divide-y divide-beige text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span className="font-mono text-xs text-charcoal">{l.action}</span>
                <span className="text-xs text-muted">{l.entity_type} · {formatDateTime(l.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
