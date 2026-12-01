"use client";

import { useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { CalendarCheck2, CheckCircle2, MessageCircle } from "lucide-react";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { EmptyState, Notice, Skeleton } from "@/components/ui/primitives";

import { formatDate, formatRupiah, formatTime } from "@/lib/utils";
import { LAST_BOOKING_KEY, type CreatedBooking } from "@/lib/booking";

interface Stored {
  booking: CreatedBooking;
  whatsappUrl: string | null;
}

const subscribe = () => () => {};
const read = () => window.sessionStorage.getItem(LAST_BOOKING_KEY);

export function BookingSuccess() {
  const raw = useSyncExternalStore(subscribe, read, () => undefined);

  if (raw === undefined) return <Skeleton className="h-96" />;

  let data: Stored | null = null;
  try {
    data = raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    data = null;
  }

  if (!data?.booking) {
    return (
      <EmptyState
        icon={CalendarCheck2}
        title="No recent booking found"
        description="If you just made a booking, check your account’s booking history."
        action={<ButtonLink href="/booking">Make a booking</ButtonLink>}
      />
    );
  }

  const { booking, whatsappUrl } = data;

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="space-y-10">
      <div className="space-y-5 text-center">
        <CheckCircle2 className="mx-auto size-12 text-green" strokeWidth={1.25} />
        <p className="eyebrow text-green">Booking request received</p>
        <h1 className="display-lg text-charcoal">Thank you.</h1>
        <p className="lede mx-auto max-w-xl">
          Your request is saved with status <strong className="text-charcoal">Pending</strong>. The barbershop will review and
          confirm your appointment.
        </p>
      </div>

      <div className="rounded-[var(--radius-md)] border border-beige bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-beige pb-5">
          <p className="text-sm text-muted">Reference</p>
          <p className="font-sans text-xl font-semibold tracking-[0.12em] text-charcoal">{booking.reference}</p>
        </div>
        <dl className="grid gap-5 pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Date & time</dt>
            <dd className="mt-1 text-charcoal">
              {formatDate(booking.appointment_date, { weekday: "long", day: "numeric", month: "long" })} · {formatTime(booking.start_time)}–{formatTime(booking.end_time)} WIB
            </dd>
          </div>
          <div>
            <dt className="text-muted">Barber</dt>
            <dd className="mt-1 text-charcoal">{booking.barber_name ?? "Assigned barber"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted">Services</dt>
            <dd className="mt-1 space-y-1 text-charcoal">
              {booking.items.map((i, idx) => (
                <p key={idx} className="flex justify-between gap-3">
                  <span>{i.name}{i.target !== "all" && ` · ${i.target === "adult" ? "Adult" : "Kids"}`}</span>
                  <span className="tabular-nums">{formatRupiah(i.price)}</span>
                </p>
              ))}
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex items-end justify-between border-t border-beige pt-5">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Total</span>
          <span className="text-2xl font-semibold text-green tabular-nums">{formatRupiah(booking.total_price)}</span>
        </div>
      </div>

      {whatsappUrl ? (
        <div className="space-y-4 text-center">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses({ size: "lg", className: "w-full sm:w-auto" })}>
            <MessageCircle className="size-4" /> Send details via WhatsApp
          </a>
          <p className="text-xs text-muted">Sending the message helps the barbershop process your request. It does not confirm the booking by itself.</p>
        </div>
      ) : (
        <Notice tone="neutral">The barbershop’s WhatsApp number hasn’t been configured yet. Your request has been saved and will be reviewed.</Notice>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/account/bookings" variant="outline">My bookings</ButtonLink>
        <ButtonLink href="/" variant="ghost">Back to home</ButtonLink>
      </div>
    </motion.div>
  );
}
