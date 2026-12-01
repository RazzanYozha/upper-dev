import type { Metadata } from "next";
import { BookingRulesForm, BusinessProfileForm, LoyaltyRulesForm, OpeningHoursForm } from "@/components/admin/settings-forms";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { requireAdmin } from "@/lib/data/auth";
import { getSettings } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  return (
    <>
      <DashboardHeader eyebrow="Admin" title="Business settings" description="Changes are validated, audit-logged and published to the website immediately." />
      <nav aria-label="Settings sections" className="mb-8 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.14em]">
        {[["#profile", "Profile"], ["#hours", "Hours"], ["#booking", "Booking"], ["#loyalty", "Loyalty"]].map(([href, label]) => (
          <a key={href} href={href} className="rounded-full border border-beige-deep px-3 py-1.5 text-charcoal hover:border-green hover:text-green">{label}</a>
        ))}
      </nav>
      <div className="space-y-8">
        <BusinessProfileForm value={settings.business_profile} />
        <OpeningHoursForm value={settings.opening_hours} />
        <BookingRulesForm value={settings.booking_rules} />
        <LoyaltyRulesForm value={settings.loyalty_rules} />
      </div>
    </>
  );
}
