import type { Metadata } from "next";
import { CalendarCheck, Gift, History, IdCard, Sparkles, Star } from "lucide-react";
import { PageContainer, SectionHeading } from "@/components/layout/section";
import { MembershipCard } from "@/components/membership/membership-card";
import { RewardCard } from "@/components/membership/reward-card";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Notice } from "@/components/ui/primitives";
import { getActiveRewards, getSettings } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Be Uppermate — UPPER Membership",
  description: "Be Uppermate — join UPPER membership for free. Keep your visit and booking history, collect loyalty points and access member rewards.",
  alternates: { canonical: "/membership" },
};

const FEATURES = [
  { icon: IdCard, title: "Digital membership card", text: "Your member ID and status, always with you." },
  { icon: Star, title: "Loyalty points", text: "Points recorded in a transparent ledger after completed, paid visits." },
  { icon: History, title: "Visit history", text: "Every completed visit kept in one place." },
  { icon: CalendarCheck, title: "Booking history", text: "Upcoming and past appointments at a glance." },
  { icon: Sparkles, title: "Favourite styles", text: "Save looks from AI Studio to revisit with your barber." },
  { icon: Gift, title: "Exclusive rewards", text: "Redeem points for member rewards when available." },
];

export default async function MembershipPage() {
  const [rewards, settings] = await Promise.all([getActiveRewards(), getSettings()]);
  const loyalty = settings.loyalty_rules;

  return (
    <>
      <section className="relative overflow-hidden bg-ivory-dim pb-20 pt-32 text-charcoal md:pb-28 md:pt-44">
        <div className="grain absolute inset-0 opacity-20" aria-hidden />
        <PageContainer className="relative grid items-center gap-14 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-6">
            <SectionHeading
              as="h1"
              eyebrow="Be Uppermate"
              title="MORE THAN JUST A MEMBER."
              description="Your grooming journey deserves more. Membership is free — create your account to start."
            />
            <Reveal className="flex flex-wrap gap-3">
              <ButtonLink href="/register" size="lg">
                Join for free
              </ButtonLink>
              <ButtonLink href="/login" variant="outline" size="lg">
                Member sign in
              </ButtonLink>
            </Reveal>
          </div>
          <Reveal className="lg:col-span-5 lg:col-start-8">
            <MembershipCard name="Your Name" memberCode="UU000000" since="2026-01-01" sample />
          </Reveal>
        </PageContainer>
      </section>

      <section className="section-y">
        <PageContainer>
          <SectionHeading eyebrow="Uppermate benefits" title="Everything in one place." />
          <div className="mt-14 grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-beige bg-beige sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={(i % 3) * 0.06} className="bg-ivory p-8">
                <Icon className="size-6 text-green" strokeWidth={1.4} />
                <h3 className="mt-6 font-serif text-2xl text-charcoal">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </Reveal>
            ))}
          </div>
        </PageContainer>
      </section>

      <section className="section-y border-t border-beige bg-beige/35">
        <PageContainer className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Loyalty points" title="How points work." />
            <div className="mt-8 space-y-4 text-charcoal-soft">
              <p>Points are added to your ledger only after a visit is marked completed and paid by the barbershop.</p>
              {loyalty.rules_text ? (
                <p className="whitespace-pre-line">{loyalty.rules_text}</p>
              ) : (
                <Notice tone="neutral" title="Earning & redemption rules">
                  The point earning and redemption rules will be announced soon. Members will see them here and in
                  their dashboard as soon as they are published.
                </Notice>
              )}
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="eyebrow mb-6 text-green">Rewards</p>
            {rewards.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {rewards.map((r) => (
                  <RewardCard key={r.id} reward={r} />
                ))}
              </div>
            ) : (
              <EmptyState icon={Gift} title="Rewards coming soon" description="The member rewards catalogue is being prepared." />
            )}
          </div>
        </PageContainer>
      </section>
    </>
  );
}
