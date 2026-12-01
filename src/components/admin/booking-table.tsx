"use client";

import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import { updateBookingNotesAction } from "@/app/admin/actions";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/booking/booking-status-badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import type { BookingWithDetails } from "@/lib/types";
import { cn, formatDate, formatDateTime, formatRupiah, formatTime, toWhatsAppDigits } from "@/lib/utils";

type Patch = { status?: "confirmed" | "cancelled" | "completed"; payment_status?: "paid" | "refunded" };

export function BookingTable({ bookings }: { bookings: BookingWithDetails[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ id: string; ok: boolean; text: string } | null>(null);

  async function patch(id: string, body: Patch, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(id);
    setMessage(null);
    const res = await fetch(`/api/bookings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const json = await res?.json().catch(() => null);
    setBusy(null);
    if (!res?.ok || !json?.ok) {
      setMessage({ id, ok: false, text: json?.error?.message ?? "Update failed." });
      return;
    }
    setMessage({ id, ok: true, text: "Booking updated." });
    router.refresh();
  }

  if (bookings.length === 0) return <EmptyState title="No bookings found" description="Try adjusting the filters." />;

  return (
    <div className="overflow-x-auto rounded-[var(--radius-md)] border border-beige bg-surface">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="border-b border-beige text-[0.6875rem] uppercase tracking-[0.14em] text-muted">
          <tr>
            <th className="px-4 py-3 font-semibold">Appointment</th>
            <th className="px-4 py-3 font-semibold">Customer</th>
            <th className="px-4 py-3 font-semibold">Services</th>
            <th className="px-4 py-3 font-semibold">Barber</th>
            <th className="px-4 py-3 text-right font-semibold">Total</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-beige">
          {bookings.map((b) => {
            const isOpen = open === b.id;
            const isBusy = busy === b.id;
            return (
              <Fragment key={b.id}>
                <tr className={cn("align-top", isOpen && "bg-beige/30")}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{formatDate(b.appointment_date, { day: "numeric", month: "short", year: "numeric" })}</p>
                    <p className="text-xs text-muted">{formatTime(b.start_time)}–{formatTime(b.end_time)} · {b.reference}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-charcoal">{b.customer_name}</p>
                    <p className="text-xs text-muted">{b.customer_phone}{b.user_id ? " · Member" : " · Guest"}</p>
                  </td>
                  <td className="max-w-56 px-4 py-3 text-charcoal-soft">
                    {b.booking_items.map((i) => `${i.service_name_snapshot}${i.target_customer_snapshot !== "all" ? ` (${i.target_customer_snapshot})` : ""}`).join(", ")}
                  </td>
                  <td className="px-4 py-3">{b.barber?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(b.total_price)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1">
                      <BookingStatusBadge status={b.status} />
                      <PaymentStatusBadge status={b.payment_status} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : b.id)}
                      aria-expanded={isOpen}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-semibold text-green hover:bg-beige"
                    >
                      Manage <ChevronDown className={cn("size-3.5 transition-transform", isOpen && "rotate-180")} />
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr className="bg-beige/30">
                    <td colSpan={7} className="px-4 pb-5 pt-1">
                      <div className="grid gap-6 lg:grid-cols-3">
                        <div className="space-y-1 text-sm">
                          <p className="eyebrow text-muted">Details</p>
                          <p>Email: {b.customer_email ?? "—"}</p>
                          {b.hairstyle_name_snapshot && <p>Reference look: {b.hairstyle_name_snapshot}</p>}
                          <p className="text-xs text-muted">Created {formatDateTime(b.created_at)}</p>
                          <a
                            href={`https://wa.me/${toWhatsAppDigits(b.customer_phone)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 pt-2 text-xs font-semibold text-green hover:underline"
                          >
                            <MessageCircle className="size-3.5" /> WhatsApp customer
                          </a>
                        </div>
                        <NotesEditor id={b.id} initial={b.notes ?? ""} />
                        <div className="space-y-2">
                          <p className="eyebrow text-muted">Actions</p>
                          <div className="flex flex-wrap gap-2">
                            {b.status === "pending" && (
                              <Button size="sm" loading={isBusy} onClick={() => patch(b.id, { status: "confirmed" })}>Confirm</Button>
                            )}
                            {b.status === "confirmed" && (
                              <Button size="sm" loading={isBusy} onClick={() => patch(b.id, { status: "completed" })}>Mark completed</Button>
                            )}
                            {b.payment_status === "unpaid" && b.status !== "cancelled" && (
                              <Button size="sm" variant="outline" disabled={isBusy} onClick={() => patch(b.id, { payment_status: "paid" })}>Mark paid</Button>
                            )}
                            {b.payment_status === "paid" && (
                              <Button size="sm" variant="outline" disabled={isBusy} onClick={() => patch(b.id, { payment_status: "refunded" }, "Mark this booking as refunded? Any points earned will be reversed.")}>
                                Mark refunded
                              </Button>
                            )}
                            {(b.status === "pending" || b.status === "confirmed") && (
                              <Button size="sm" variant="danger" disabled={isBusy} onClick={() => patch(b.id, { status: "cancelled" }, "Cancel this booking? The time slot will be released.")}>
                                Cancel
                              </Button>
                            )}
                          </div>
                          {b.status === "completed" && b.payment_status === "paid" && b.user_id && (
                            <p className="text-xs text-muted">Loyalty points (if enabled) are awarded automatically, once per booking.</p>
                          )}
                          {message?.id === b.id && (
                            <p role="status" className={cn("text-xs", message.ok ? "text-green" : "text-danger")}>{message.text}</p>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function NotesEditor({ id, initial }: { id: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <label htmlFor={`notes-${id}`} className="eyebrow block text-muted">Notes</label>
      <textarea
        id={`notes-${id}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={1000}
        className="min-h-20 w-full rounded-[var(--radius-sm)] border border-beige-deep bg-surface px-3 py-2 text-sm focus:border-green focus:outline-none"
      />
      <div className="flex items-center gap-3">
        <Button size="sm" variant="outline" loading={pending} onClick={() => start(async () => setSaved((await updateBookingNotesAction(id, value))?.message ?? null))}>
          Save notes
        </Button>
        {saved && <span className="text-xs text-muted">{saved}</span>}
      </div>
    </div>
  );
}
