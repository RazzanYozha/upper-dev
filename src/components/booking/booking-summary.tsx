import { serviceLabel } from "@/lib/services";
import type { Service } from "@/lib/types";
import { formatDate, formatRupiah, formatTime } from "@/lib/utils";

export function BookingSummary({
  services,
  barberName,
  date,
  time,
  customer,
  look,
}: {
  services: Service[];
  barberName: string;
  date: string | null;
  time: string | null;
  customer?: { name: string; phone: string; email?: string; notes?: string };
  look?: string | null;
}) {
  const total = services.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="space-y-6">
      <dl className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface">
        <Row label="Services">
          <ul className="space-y-1.5">
            {services.map((s) => (
              <li key={s.id} className="flex justify-between gap-4">
                <span>{serviceLabel(s)}</span>
                <span className="tabular-nums">{formatRupiah(s.price)}</span>
              </li>
            ))}
            {services.length === 0 && <li className="text-muted">No service selected</li>}
          </ul>
        </Row>
        {look && <Row label="Reference look">{look}</Row>}
        <Row label="Barber">{barberName}</Row>
        <Row label="Date">{date ? formatDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "—"}</Row>
        <Row label="Time">{time ? `${formatTime(time)} WIB` : "—"}</Row>
        {customer && (
          <Row label="Customer">
            <p>{customer.name}</p>
            <p className="text-muted">{customer.phone}</p>
            {customer.email && <p className="text-muted">{customer.email}</p>}
            {customer.notes && <p className="mt-2 text-sm italic text-muted">“{customer.notes}”</p>}
          </Row>
        )}
      </dl>
      <div className="flex items-end justify-between border-t border-charcoal/15 pt-4">
        <span className="eyebrow text-muted">Estimated total</span>
        <span className="font-sans text-3xl font-semibold text-green tabular-nums">{formatRupiah(total)}</span>
      </div>
      <p className="text-xs text-muted">The final price is confirmed by the barbershop.</p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-5 py-4 text-sm sm:grid-cols-[140px_1fr] sm:gap-6">
      <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-muted">{label}</dt>
      <dd className="text-charcoal">{children}</dd>
    </div>
  );
}
