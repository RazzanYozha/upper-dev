import { Badge } from "@/components/ui/primitives";
import type { BookingStatus, PaymentStatus } from "@/lib/types";

const STATUS: Record<BookingStatus, { label: string; tone: "warning" | "green" | "danger" | "solid" }> = {
  pending: { label: "Pending", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "danger" },
  completed: { label: "Completed", tone: "solid" },
};

const PAYMENT: Record<PaymentStatus, { label: string; tone: "neutral" | "green" | "danger" }> = {
  unpaid: { label: "Unpaid", tone: "neutral" },
  paid: { label: "Paid", tone: "green" },
  refunded: { label: "Refunded", tone: "danger" },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={PAYMENT[status].tone}>{PAYMENT[status].label}</Badge>;
}
