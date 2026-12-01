import Link from "next/link";
import { cacheLife } from "next/cache";
import { AtSign as Instagram, MapPin, MessageCircle } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Placeholder } from "@/components/ui/primitives";
import { CATEGORY_META, PRIMARY_NAV, SITE } from "@/config/site";
import { getSettings } from "@/lib/data/catalog";
import { DAY_NAMES, DAY_ORDER, hasOpeningHours } from "@/lib/settings";
import { SERVICE_CATEGORIES } from "@/lib/types";

export async function Footer() {
  "use cache";
  cacheLife("hours");
  const settings = await getSettings();
  const profile = settings.business_profile;
  const hours = settings.opening_hours;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-beige bg-ivory text-charcoal">
      <div className="container-page grid gap-14 py-20 md:grid-cols-2 lg:grid-cols-12 lg:gap-10 lg:py-24">
        <div className="space-y-6 lg:col-span-4">
          <Logo logoUrl={profile.logo_url} height={128} className="-ml-3" />
          <p className="font-serif text-3xl leading-tight">{SITE.slogan}</p>
          <p className="max-w-xs text-sm leading-relaxed text-charcoal/70">{SITE.tagline}</p>
          {profile.instagram_url ? (
            <a
              href={profile.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-charcoal/80 transition-colors hover:text-charcoal"
            >
              <Instagram className="size-4" strokeWidth={1.5} /> Instagram
            </a>
          ) : (
            <p className="inline-flex items-center gap-2 text-sm text-charcoal/50">
              <Instagram className="size-4" strokeWidth={1.5} /> Instagram link not configured
            </p>
          )}
        </div>

        <FooterColumn title="Explore" className="lg:col-span-2">
          <FooterLink href="/">Home</FooterLink>
          {PRIMARY_NAV.map((item) => (
            <FooterLink key={item.href} href={item.href}>
              {item.label}
            </FooterLink>
          ))}
          <FooterLink href="/booking">Book Now</FooterLink>
        </FooterColumn>

        <FooterColumn title="Services" className="lg:col-span-2">
          {SERVICE_CATEGORIES.map((c) => (
            <FooterLink key={c} href={`/services#${CATEGORY_META[c].anchor}`}>
              {CATEGORY_META[c].label}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Visit" className="lg:col-span-4">
          <div className="space-y-5 text-sm text-charcoal/80">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
              {profile.address ? <span>{profile.address}</span> : <FooterPlaceholder>Address to be announced</FooterPlaceholder>}
            </p>
            <p className="flex gap-3">
              <MessageCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
              {profile.whatsapp ? <span>WhatsApp {profile.whatsapp}</span> : <FooterPlaceholder>Contact number to be announced</FooterPlaceholder>}
            </p>
            <div>
              <p className="mb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-charcoal/60">Opening hours</p>
              {hasOpeningHours(hours) ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                  {DAY_ORDER.map((d) => {
                    const day = hours.days[String(d) as keyof typeof hours.days];
                    return (
                      <div key={d} className="contents">
                        <dt className="text-charcoal/60">{DAY_NAMES[d].slice(0, 3)}</dt>
                        <dd>{day ? `${day.open} – ${day.close}` : "Closed"}</dd>
                      </div>
                    );
                  })}
                </dl>
              ) : (
                <FooterPlaceholder>Opening hours to be announced</FooterPlaceholder>
              )}
            </div>
          </div>
        </FooterColumn>
      </div>

      <div className="border-t border-charcoal/15">
        <div className="container-page flex flex-col gap-3 py-6 text-xs text-charcoal/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {profile.name}. All rights reserved.</p>
          <p className="tracking-[0.2em]">{SITE.slogan}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-5 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-charcoal/60">{title}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="w-fit text-sm text-charcoal/85 transition-colors hover:text-charcoal">
      {children}
    </Link>
  );
}

function FooterPlaceholder({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-charcoal/50 [&_*]:text-charcoal/50">
      <Placeholder>{children}</Placeholder>
    </span>
  );
}
