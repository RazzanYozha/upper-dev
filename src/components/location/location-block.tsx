import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { Placeholder } from "@/components/ui/primitives";
import type { BusinessSettings } from "@/lib/settings";
import { DAY_NAMES, DAY_ORDER, hasOpeningHours } from "@/lib/settings";
import { toWhatsAppDigits } from "@/lib/utils";

/** Location, contact and opening hours — all values come from Business Settings. */
export function LocationBlock({ settings }: { settings: BusinessSettings }) {
  const p = settings.business_profile;
  const hours = settings.opening_hours;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="space-y-10 lg:col-span-5">
        <InfoRow icon={MapPin} label="Location">
          {p.address ? <p className="whitespace-pre-line">{p.address}</p> : <Placeholder>Address to be announced</Placeholder>}
          {p.maps_url && (
            <a href={p.maps_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-green underline-offset-4 hover:underline">
              Open in Google Maps
            </a>
          )}
        </InfoRow>

        <InfoRow icon={Clock} label="Opening hours">
          {hasOpeningHours(hours) ? (
            <dl className="grid max-w-xs grid-cols-[1fr_auto] gap-y-1.5">
              {DAY_ORDER.map((d) => {
                const day = hours.days[String(d) as keyof typeof hours.days];
                return (
                  <div key={d} className="contents">
                    <dt className="text-muted">{DAY_NAMES[d]}</dt>
                    <dd className="text-right tabular-nums">{day ? `${day.open} – ${day.close}` : "Closed"}</dd>
                  </div>
                );
              })}
            </dl>
          ) : (
            <Placeholder>Opening hours to be announced</Placeholder>
          )}
        </InfoRow>

        <InfoRow icon={MessageCircle} label="Contact">
          <div className="space-y-1">
            {p.whatsapp ? (
              <a href={`https://wa.me/${toWhatsAppDigits(p.whatsapp)}`} target="_blank" rel="noopener noreferrer" className="block hover:text-green">
                WhatsApp {p.whatsapp}
              </a>
            ) : (
              <Placeholder>WhatsApp number to be announced</Placeholder>
            )}
            {p.phone && (
              <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-green">
                <Phone className="size-3.5" /> {p.phone}
              </a>
            )}
            {p.email && (
              <a href={`mailto:${p.email}`} className="block hover:text-green">
                {p.email}
              </a>
            )}
          </div>
        </InfoRow>
      </div>

      <div className="lg:col-span-7">
        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-beige">
          <svg className="absolute inset-0 h-full w-full text-charcoal/10" aria-hidden>
            <defs>
              <pattern id="map-grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M48 0H0v48" fill="none" stroke="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#map-grid)" />
            <path d="M-20 260 C 200 180, 380 320, 700 200 S 1100 260, 1300 180" stroke="currentColor" strokeWidth="18" fill="none" />
            <path d="M380 -20 C 360 200, 460 400, 420 900" stroke="currentColor" strokeWidth="12" fill="none" />
          </svg>
          <div className="relative flex flex-col items-center gap-3 px-6 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-green text-ivory shadow-[var(--shadow-lift)]">
              <MapPin className="size-6" strokeWidth={1.5} />
            </span>
            {p.maps_url ? (
              <a href={p.maps_url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-green hover:underline">
                View location on Google Maps
              </a>
            ) : (
              <p className="max-w-xs text-sm text-muted">Map will appear once the barbershop address is configured.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-green/25 text-green">
        <Icon className="size-[18px]" strokeWidth={1.5} />
      </span>
      <div className="space-y-2 pt-1">
        <p className="eyebrow text-muted">{label}</p>
        <div className="text-[0.9375rem] text-charcoal">{children}</div>
      </div>
    </div>
  );
}
