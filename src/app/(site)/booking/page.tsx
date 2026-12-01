import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizard, WizardSkeleton } from "@/components/booking/booking-wizard";
import { PageContainer, PageHero } from "@/components/layout/section";
import { getSessionUser } from "@/lib/data/auth";
import { getBarbers, getServices, getSettings } from "@/lib/data/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import { SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/types";

export const metadata: Metadata = {
  title: "Book an Appointment",
  description: "Book your haircut, grooming, colouring or texture appointment at UPPER Barbershop.",
  alternates: { canonical: "/booking" },
};

export default function BookingPage(props: PageProps<"/booking">) {
  return (
    <>
      <PageHero
        eyebrow="Booking"
        title={
          <>
            Reserve your
            <span className="italic text-green"> chair.</span>
          </>
        }
        description="Choose your services, barber and time. Your request is sent to the barbershop for confirmation."
      />
      <section className="section-y !pt-14">
        <PageContainer>
          <Suspense fallback={<WizardSkeleton />}>
            <BookingLoader searchParams={props.searchParams} />
          </Suspense>
        </PageContainer>
      </section>
    </>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function BookingLoader({ searchParams }: { searchParams: PageProps<"/booking">["searchParams"] }) {
  const [params, services, barbers, settings, user] = await Promise.all([
    searchParams,
    getServices(),
    getBarbers(),
    getSettings(),
    getSessionUser(),
  ]);

  const categoryParam = first(params.category);
  const category = SERVICE_CATEGORIES.includes(categoryParam as ServiceCategory) ? (categoryParam as ServiceCategory) : undefined;
  const look = first(params.look)?.slice(0, 120);

  return (
    <BookingWizard
      services={services}
      barbers={barbers}
      openingHours={settings.opening_hours}
      maxAdvanceDays={settings.booking_rules.max_advance_days}
      allowGuest={settings.booking_rules.allow_guest_booking}
      policyText={settings.booking_rules.policy_text}
      backendReady={isSupabaseConfigured}
      whatsappConfigured={Boolean(settings.business_profile.whatsapp)}
      user={
        user
          ? { name: user.profile?.full_name ?? "", phone: user.profile?.phone ?? "", email: user.email }
          : null
      }
      prefill={{
        serviceId: first(params.service),
        category,
        hairstyleId: first(params.hairstyle),
        look,
      }}
    />
  );
}
