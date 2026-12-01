import type { Metadata } from "next";
import { BookingTable } from "@/components/admin/booking-table";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { Button, ButtonLink } from "@/components/ui/button";
import { getAdminBookings } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";
import type { BookingStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Bookings" };

const STATUSES: BookingStatus[] = ["pending", "confirmed", "completed", "cancelled"];
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminBookingsPage(props: PageProps<"/admin/bookings">) {
  await requireAdmin();
  const params = await props.searchParams;
  const statusParam = first(params.status);
  const status = STATUSES.includes(statusParam as BookingStatus) ? (statusParam as BookingStatus) : undefined;
  const dateParam = first(params.date);
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : undefined;
  const q = first(params.q)?.slice(0, 60);

  const bookings = await getAdminBookings({ status, date, q });

  const control = "h-11 rounded-[var(--radius-sm)] border border-beige-deep bg-surface px-3 text-sm focus:border-green focus:outline-none";

  return (
    <>
      <DashboardHeader eyebrow="Admin" title="Bookings" description="Confirm, complete, cancel and record payment. Every change is audit-logged." />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-3" role="search">
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold text-muted">
          Search
          <input name="q" defaultValue={q} placeholder="Name, phone, email or reference" className={control} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
          Status
          <select name="status" defaultValue={status ?? ""} className={control}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">{s[0].toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
          Date
          <input type="date" name="date" defaultValue={date} className={control} />
        </label>
        <Button type="submit" size="sm" className="h-11">Apply</Button>
        {(status || date || q) && (
          <ButtonLink href="/admin/bookings" variant="ghost" size="sm" className="h-11">Clear</ButtonLink>
        )}
      </form>

      <p className="mb-3 text-xs text-muted">{bookings.length} booking{bookings.length === 1 ? "" : "s"}{bookings.length === 200 ? " (showing latest 200)" : ""}</p>
      <BookingTable bookings={bookings} />
    </>
  );
}
