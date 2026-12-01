import { CalendarDays } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import type { BookingWithDetails } from "@/lib/types";
import { formatDate, formatRupiah, formatTime } from "@/lib/utils";
import { BookingStatusBadge, PaymentStatusBadge } from "./booking-status-badge";

export function CustomerBookingList({ bookings, emptyTitle = "No bookings yet" }: { bookings: BookingWithDetails[]; emptyTitle?: string }) {
  if (bookings.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title={emptyTitle}
        description="When you book while signed in, your appointments appear here."
        action={<ButtonLink href="/booking">Book an appointment</ButtonLink>}
      />
    );
  }

  return (
    <ul className="space-y-3">
      {bookings.map((b) => (
        <li key={b.id} className="grid gap-4 rounded-[var(--radius-md)] border border-beige bg-surface p-5 sm:grid-cols-[110px_1fr_auto] sm:items-center">
          <div className="flex items-baseline gap-2 sm:block">
            <p className="font-serif text-3xl leading-none text-charcoal">{formatDate(b.appointment_date, { day: "numeric" })}</p>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              {formatDate(b.appointment_date, { month: "short", year: "numeric" })}
            </p>
          </div>
          <div className="min-w-0 space-y-1">
            <p className="font-medium text-charcoal">
              {b.booking_items.map((i) => `${i.service_name_snapshot}${i.target_customer_snapshot !== "all" ? ` (${i.target_customer_snapshot === "adult" ? "Adult" : "Kids"})` : ""}`).join(", ")}
            </p>
            <p className="text-sm text-muted">
              {formatTime(b.start_time)}–{formatTime(b.end_time)} WIB · {b.barber?.name ?? "Barber"} · Ref {b.reference}
            </p>
            {b.hairstyle_name_snapshot && <p className="text-xs text-muted">Look: {b.hairstyle_name_snapshot}</p>}
          </div>
          <div className="flex items-center gap-3 sm:flex-col sm:items-end">
            <span className="font-semibold tabular-nums text-charcoal">{formatRupiah(b.total_price)}</span>
            <div className="flex gap-1.5">
              <BookingStatusBadge status={b.status} />
              {b.status !== "cancelled" && <PaymentStatusBadge status={b.payment_status} />}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
