import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { CATEGORY_META, SITE } from "@/config/site";
import { SERVICE_CATEGORIES } from "@/lib/types";

const MARQUEE = ["Haircut", "Beard Grooming", "Coloring", "Highlight", "Perming", "DownPerm", "Be Uppermate", "AI Studio"];

/**
 * Brand-led hero (no model photography): the official logo, the slogan, studio
 * lighting, heritage barber-pole accents and an at-a-glance service index.
 */
export function Hero({ logoUrl }: { logoUrl?: string }) {
  return (
    <section className="relative isolate flex min-h-svh flex-col overflow-hidden pt-20">
      {/* ---- Atmosphere: studio light, vignette, grain ---- */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_45%_at_50%_58%,rgb(247_247_229/0.12),transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_90%_at_50%_40%,transparent_55%,rgb(0_20_17/0.55))]" />
        <div className="grain absolute inset-0 opacity-70" />
        {/* Logo watermark: the official logo artwork with its green background made transparent */}
        <Image
          src="/brand/upper-logo-watermark.png"
          alt=""
          width={471}
          height={471}
          priority
          className="absolute left-1/2 top-1/2 aspect-square w-[min(150vw,760px)] -translate-x-1/2 -translate-y-[54%] select-none opacity-[0.06] sm:w-[min(92vw,820px)]"
        />
      </div>

      {/* ---- Heritage barber-pole pillars (from the logo) ---- */}
      <BarberPole className="left-[max(1.5rem,calc(50%-41rem))]" />
      <BarberPole className="right-[max(1.5rem,calc(50%-41rem))]" flip />

      {/* ---- Brand block ---- */}
      <div className="container-page flex flex-1 flex-col items-center justify-center py-12 text-center lg:py-16">
        <Reveal y={16}>
          {/* Logo shown unaltered on a matching plate, framed as a heritage badge */}
          <span className="relative inline-flex bg-ivory p-2.5 shadow-[0_30px_60px_-25px_rgb(0_20_17/0.8)] ring-1 ring-charcoal/25 sm:p-3">
            <span className="pointer-events-none absolute -inset-2 border border-charcoal/10" aria-hidden />
            <Logo logoUrl={logoUrl} height={150} priority className="h-[104px]! w-[104px]! sm:h-[140px]! sm:w-[140px]!" />
          </span>
        </Reveal>

        <Reveal delay={0.08} className="mt-8">
          <p className="eyebrow flex items-center justify-center gap-4 text-charcoal/80">
            <span className="h-px w-10 bg-charcoal/40 sm:w-16" aria-hidden />
            {SITE.name}
            <span className="h-px w-10 bg-charcoal/40 sm:w-16" aria-hidden />
          </p>
        </Reveal>

        <Reveal delay={0.16} className="mt-6">
          <h1 className="font-serif text-[clamp(2.6rem,6.2vw,6rem)] font-medium leading-[0.95] tracking-[-0.015em] text-charcoal">
            UPPER YOUR HAIR,
            <br />
            <span className="italic">UPPER YOUR STYLE.</span>
          </h1>
        </Reveal>

        <Reveal delay={0.24} className="mt-7">
          <p className="lede mx-auto max-w-xl">
            More than a haircut — a grooming experience designed around you. {SITE.tagline}
          </p>
        </Reveal>

        <Reveal delay={0.32} className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <ButtonLink href="/services" size="lg">
            Explore our services
          </ButtonLink>
          <ButtonLink href="/ai-studio" variant="outline" size="lg">
            Discover AI Studio
          </ButtonLink>
        </Reveal>
      </div>

      {/* ---- Service index ---- */}
      <Reveal delay={0.4} className="container-page w-full">
        <nav aria-label="Service categories" className="grid grid-cols-2 border-t border-charcoal/15 lg:grid-cols-4">
          {SERVICE_CATEGORIES.map((category, i) => {
            const meta = CATEGORY_META[category];
            return (
              <Link
                key={category}
                href={`/services#${meta.anchor}`}
                className="group relative flex items-end justify-between gap-3 border-charcoal/15 px-1 py-5 transition-colors hover:bg-charcoal/[0.04] sm:px-4 lg:py-6 [&:not(:nth-child(2n))]:border-r lg:[&:not(:last-child)]:border-r"
              >
                <span className="text-left">
                  <span className="block font-sans text-[0.625rem] font-semibold tracking-[0.2em] text-charcoal/50">0{i + 1}</span>
                  <span className="mt-1 block font-serif text-2xl leading-none text-charcoal sm:text-[1.75rem]">{meta.label}</span>
                </span>
                <ArrowUpRight className="mb-1 size-4 shrink-0 text-charcoal/50 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-charcoal" />
              </Link>
            );
          })}
        </nav>
      </Reveal>

      {/* ---- Marquee ---- */}
      <div className="mt-2 overflow-hidden border-y border-charcoal/15 bg-ivory-dim/60 py-4" aria-hidden>
        <div className="animate-marquee flex w-max">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {MARQUEE.map((item) => (
                <span key={`${copy}-${item}`} className="flex items-center whitespace-nowrap px-6 text-[0.75rem] font-semibold uppercase tracking-[0.28em] text-charcoal/75">
                  {item}
                  <span className="ml-12 text-charcoal/35">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Thin vertical barber pole echoing the poles in the logo. Decorative, desktop only. */
function BarberPole({ className, flip }: { className: string; flip?: boolean }) {
  return (
    <div className={`pointer-events-none absolute top-1/2 hidden h-[46vh] max-h-[440px] w-3.5 -translate-y-1/2 flex-col items-center xl:flex ${className}`} aria-hidden>
      <span className="h-3 w-5 rounded-t-full border border-b-0 border-charcoal/30" />
      <span
        className="w-full flex-1 border-x border-charcoal/30"
        style={{
          backgroundImage: `repeating-linear-gradient(${flip ? "-" : ""}45deg, rgb(247 247 229 / 0.28) 0 6px, transparent 6px 14px)`,
        }}
      />
      <span className="h-3 w-5 rounded-b-full border border-t-0 border-charcoal/30" />
    </div>
  );
}
