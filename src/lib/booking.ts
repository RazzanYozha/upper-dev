/** sessionStorage key holding the last submitted booking for the success page. */
export const LAST_BOOKING_KEY = "upperu:last-booking";

import { formatDate, formatRupiah, formatTime, toWhatsAppDigits } from "@/lib/utils";

export interface CreatedBooking {
  id: string;
  reference: string;
  barber_id: string;
  barber_name: string | null;
  appointment_date: string;
  start_time: string;
  end_time: string;
  total_price: number;
  status: "pending";
  hairstyle: string | null;
  items: Array<{ name: string; target: "adult" | "kids" | "all"; price: number }>;
}

/** Builds the WhatsApp confirmation message. Opening WhatsApp does NOT confirm a booking. */
export function buildWhatsAppMessage(booking: CreatedBooking, customer: { name: string; phone: string; notes?: string }) {
  const lines = [
    "Hello UPPER, I would like to confirm my booking request.",
    "",
    `Reference: ${booking.reference}`,
    `Name: ${customer.name}`,
    `WhatsApp: ${customer.phone}`,
    `Date: ${formatDate(booking.appointment_date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`,
    `Time: ${formatTime(booking.start_time)} – ${formatTime(booking.end_time)} WIB`,
    `Barber: ${booking.barber_name ?? "Next available"}`,
    "Services:",
    ...booking.items.map((i) => `• ${i.name}${i.target !== "all" ? ` (${i.target === "adult" ? "Adult" : "Kids"})` : ""} — ${formatRupiah(i.price)}`),
    `Total: ${formatRupiah(booking.total_price)}`,
  ];
  if (booking.hairstyle) lines.push(`Reference look: ${booking.hairstyle}`);
  if (customer.notes) lines.push(`Notes: ${customer.notes}`);
  lines.push("", "Status: PENDING — awaiting confirmation from UPPER.");
  return lines.join("\n");
}

export function buildWhatsAppUrl(businessNumber: string, message: string): string | null {
  const digits = toWhatsAppDigits(businessNumber);
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Maps database error codes raised by SQL functions to safe user-facing messages. */
const DB_ERRORS: Record<string, { status: number; message: string }> = {
  SLOT_UNAVAILABLE: { status: 409, message: "That time is no longer available. Please choose another slot." },
  GUEST_BOOKING_DISABLED: { status: 401, message: "Please sign in to make a booking." },
  INVALID_SERVICES: { status: 422, message: "One or more selected services are no longer available." },
  INVALID_CUSTOMER: { status: 422, message: "Please check your name and WhatsApp number." },
  INVALID_TRANSITION: { status: 409, message: "This status change is not allowed." },
  FORBIDDEN: { status: 403, message: "You do not have permission to do that." },
  NOT_FOUND: { status: 404, message: "Not found." },
  AUTH_REQUIRED: { status: 401, message: "Please sign in first." },
  REDEMPTION_DISABLED: { status: 409, message: "Reward redemption is not available yet." },
  NO_MEMBERSHIP: { status: 404, message: "No membership found for this account." },
  MEMBERSHIP_INACTIVE: { status: 403, message: "Your membership is not active." },
  REWARD_UNAVAILABLE: { status: 404, message: "This reward is not available." },
  INSUFFICIENT_POINTS: { status: 409, message: "Not enough points." },
  INVALID_POINTS: { status: 422, message: "Enter a non-zero number of points." },
  REASON_REQUIRED: { status: 422, message: "Please provide a reason (at least 3 characters)." },
};

export function mapDbError(error: { message?: string; code?: string } | null | undefined) {
  const key = Object.keys(DB_ERRORS).find((k) => error?.message?.includes(k));
  if (key) return { code: key, ...DB_ERRORS[key] };
  return { code: "SERVER_ERROR", status: 500, message: "Something went wrong. Please try again." };
}
