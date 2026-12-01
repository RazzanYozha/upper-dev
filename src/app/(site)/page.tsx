import Link from "next/link";
import { ArrowRight, ArrowUpRight, Gift, History, ScanFace, Sparkles, Star, UserRoundCheck } from "lucide-react";
import { BarberCard } from "@/components/barbers/barber-card";
import { ImageSlot } from "@/components/brand/image-slot";
import Image from "next/image";
import { PageContainer, SectionHeading } from "@/components/layout/section";
import { LocationBlock } from "@/components/location/location-block";
import { MembershipCard } from "@/components/membership/membership-card";
import { ImageReveal, Reveal } from "@/components/motion/reveal";
import { InteractiveModel } from "@/components/services/interactive-model";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { Hero } from "@/components/home/hero";
import { MEDIA, MODEL_PHOTO } from "@/config/media";
import { CATEGORY_META } from "@/config/site";
import { getBarbers, getServices, getSettings } from "@/lib/data/catalog";
import { groupServices, startingPrice } from "@/lib/services";
import { SERVICE_CATEGORIES } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

export default async function HomePage() {
  const [services, barbers, settings] = await Promise.all([getServices(), getBarbers(), getSettings()]);
  const groups = groupServices(services);

  return (
    <>
      <Hero logoUrl={settings.business_profile.logo_url} />

      {/* ---------------- C. Interactive grooming experience ---------------- */}
      <section className="section-y">
        <PageContainer>
          <SectionHeading
            eyebrow="Interactive grooming experience"
            title="Explore your look, area by area."
            description="Select the hair, beard, colour or texture on the model to discover the services designed for it."
          />
          <div className="mt-14">
            <InteractiveModel groups={groups} variant="compact" />
          </div>
        </PageContainer>
      </section>

      {/* ---------------- B. Services ---------------- */}
      <section className="section-y bg-beige/45">
        <PageContainer>
          <SectionHeading
            eyebrow="Our services"
            title="Four disciplines. One standard."
            description="Explore haircut, grooming, colouring and texture services — each delivered with the same attention to detail."
            action={
              <ButtonLink href="/services" variant="outline">
                Services &amp; pricing <ArrowRight className="size-4" />
              </ButtonLink>
            }
          />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICE_CATEGORIES.map((category, i) => {
              const meta = CATEGORY_META[category];
              const from = startingPrice(groups[category].flatMap((g) => g.variants));
              return (
                <Reveal key={category} delay={i * 0.08} className={i % 2 === 1 ? "lg:mt-16" : ""}>
                  <Link href={`/services#${meta.anchor}`} className="group block">
                    <ImageSlot
                      asset={MEDIA.categories[category]}
                      label={meta.label}
                      className="aspect-[4/3] rounded-[var(--radius-md)] sm:aspect-[3/4]"
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    />
                    <div className="mt-5 flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-serif text-3xl text-charcoal">{meta.label}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{meta.summary}</p>
                      </div>
                      <ArrowUpRight className="mt-2 size-5 shrink-0 text-green transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                    <p className="mt-4 flex items-center justify-between border-t border-beige-deep pt-4 text-xs font-semibold uppercase tracking-[0.16em]">
                      <span className="text-green">Explore</span>
                      {from !== null && <span className="normal-case tracking-normal text-muted">From {formatRupiah(from)}</span>}
                    </p>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* ---------------- D. AI Studio ---------------- */}
      <section className="section-y relative overflow-hidden bg-green text-ivory">
        <PageContainer className="grid items-center gap-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading
              tone="light"
              eyebrow="AI Studio · Live"
              title="KNOW YOUR FACE. FIND YOUR STYLE."
              description="Turn on your camera and AI Studio maps your face shape live, lets you try new hair colours on yourself and recommends styles that suit you — then book the look with your barber."
            />
            <Reveal className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/ai-studio" variant="light" size="lg">
                Explore AI Studio
              </ButtonLink>
            </Reveal>
            <p className="mt-6 text-xs text-ivory/60">Runs entirely on your device — your camera feed and photos are never uploaded or stored.</p>
          </div>
          <Reveal className="lg:col-span-6">
            <div className="relative mx-auto aspect-square max-w-md">
              <div className="absolute inset-0 rounded-full border border-ivory/15" />
              <div className="absolute inset-8 rounded-full border border-ivory/20" />
              <div className="absolute inset-16 overflow-hidden rounded-full bg-ivory/10">
                <Image src={MODEL_PHOTO.src} alt="" fill sizes="320px" className="object-cover object-[50%_20%]" />
                <div className="animate-scan absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-transparent via-ivory/25 to-transparent" aria-hidden />
              </div>
              {[
                { icon: ScanFace, text: "Face shape", pos: "left-0 top-10" },
                { icon: Sparkles, text: "Style match", pos: "right-0 top-1/3" },
                { icon: Star, text: "Book the look", pos: "bottom-6 left-6" },
              ].map(({ icon: Icon, text, pos }) => (
                <span
                  key={text}
                  className={`absolute ${pos} inline-flex items-center gap-2 rounded-full bg-ivory px-3.5 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-green shadow-[var(--shadow-lift)]`}
                >
                  <Icon className="size-3.5" /> {text}
                </span>
              ))}
            </div>
          </Reveal>
        </PageContainer>
      </section>

      {/* ---------------- E. Membership ---------------- */}
      <section className="section-y">
        <PageContainer className="grid items-center gap-14 lg:grid-cols-12">
          <Reveal className="order-2 lg:order-1 lg:col-span-5">
            <MembershipCard name="Your Name" memberCode="UU000000" since="2026-01-01" sample />
          </Reveal>
          <div className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
            <SectionHeading
              eyebrow="Be Uppermate"
              title="MORE THAN JUST A MEMBER."
              description="Your grooming journey deserves more. Become an Uppermate for free and keep every visit, booking and reward in one place."
            />
            <ul className="mt-10 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {[
                { icon: UserRoundCheck, text: "Free membership" },
                { icon: Star, text: "Loyalty points" },
                { icon: History, text: "Visit & booking history" },
                { icon: Gift, text: "Exclusive rewards" },
              ].map(({ icon: Icon, text }, i) => (
                <li key={text} className="border-b border-beige pb-5">
                  <Reveal delay={i * 0.06} className="flex items-center gap-4">
                    <Icon className="size-5 text-green" strokeWidth={1.5} />
                    <span className="font-medium">{text}</span>
                  </Reveal>
                </li>
              ))}
            </ul>
            <Reveal className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/register">Join for free</ButtonLink>
              <ButtonLink href="/membership" variant="outline">
                About the club
              </ButtonLink>
            </Reveal>
          </div>
        </PageContainer>
      </section>

      {/* ---------------- F. Gallery ---------------- */}
      <section className="section-y bg-beige/45">
        <PageContainer>
          <SectionHeading eyebrow="Gallery" title="The work, up close." />
          <div className="mt-14 grid auto-rows-[220px] grid-cols-2 gap-4 md:auto-rows-[260px] md:grid-cols-4">
            {MEDIA.gallery.map((item, i) => (
              <ImageReveal
                key={item.key}
                delay={i * 0.06}
                className={
                  ["col-span-2 row-span-2", "", "row-span-2", "", "col-span-2 md:col-span-4"][i] ?? ""
                }
              >
                <ImageSlot
                  asset={item.asset}
                  label={item.label}
                  className="group h-full rounded-[var(--radius-md)]"
                  tone={i === 2 ? "green" : "beige"}
                  sizes="(min-width: 768px) 25vw, 50vw"
                />
              </ImageReveal>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* ---------------- G. Barbers ---------------- */}
      <section className="section-y">
        <PageContainer>
          <SectionHeading eyebrow="Our barbers" title="The hands behind the craft." />
          <div className="mt-14">
            {barbers.length > 0 ? (
              <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                {barbers.map((barber, i) => (
                  <Reveal key={barber.id} delay={i * 0.06}>
                    <BarberCard barber={barber} />
                  </Reveal>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={UserRoundCheck}
                title="Barber profiles coming soon"
                description="Our team will be introduced here shortly."
              />
            )}
          </div>
        </PageContainer>
      </section>

      {/* ---------------- H. Location ---------------- */}
      <section className="section-y border-t border-beige">
        <PageContainer>
          <SectionHeading eyebrow="Visit us" title="Location & opening hours" className="mb-14" />
          <LocationBlock settings={settings} />
        </PageContainer>
      </section>
      {/* ---------------- A. Brand introduction ---------------- */}
      <section className="section-y bg-beige/45">
        <PageContainer className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <SectionHeading
              eyebrow="The UPPER philosophy"
              title="MORE THAN JUST A HAIRCUT."
              description={
                <>
                  <p>
                    UPPER is a modern grooming destination that brings traditional barber craftsmanship together
                    with contemporary style. Every visit begins with you — your features, your routine and the way you
                    want to be seen.
                  </p>
                  <p className="mt-4">
                    We believe a great cut is an expression of identity. Precision, patience and attention to detail
                    turn everyday grooming into confidence you carry out the door.
                  </p>
                </>
              }
            />
            <Reveal className="mt-10">
              <ButtonLink href="/our-story" variant="outline">
                Read our story <ArrowRight className="size-4" />
              </ButtonLink>
            </Reveal>
          </div>
          <div className="grid grid-cols-3 gap-6 self-end border-t border-beige pt-8 lg:col-span-5 lg:grid-cols-1 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            {[
              { k: "Craft", v: "Traditional technique, modern finish." },
              { k: "Identity", v: "Styles shaped around the individual." },
              { k: "Care", v: "Considered detail in every visit." },
            ].map((item, i) => (
              <Reveal key={item.k} delay={i * 0.08}>
                <p className="font-serif text-3xl text-green lg:text-4xl">{item.k}</p>
                <p className="mt-1 text-sm text-muted">{item.v}</p>
              </Reveal>
            ))}
          </div>
        </PageContainer>
      </section>

    </>
  );
}
