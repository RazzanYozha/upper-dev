import type { Metadata } from "next";
import { ImageSlot } from "@/components/brand/image-slot";
import { PageContainer, PageHero, SectionHeading } from "@/components/layout/section";
import { ImageReveal, Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { MEDIA } from "@/config/media";
import { SITE } from "@/config/site";

export const metadata: Metadata = {
  title: "Our Story",
  description: SITE.description,
  alternates: { canonical: "/our-story" },
};

const VALUES = [
  { title: "Quality craftsmanship", text: "Traditional barbering technique, practised with precision and patience." },
  { title: "Personal identity", text: "Every cut begins with who you are, not with a template." },
  { title: "Confidence", text: "Grooming that carries into how you show up every day." },
  { title: "Modern grooming", text: "Contemporary styles and services, delivered with a timeless standard." },
  { title: "Premium service", text: "A considered experience from the moment you book." },
  { title: "Attention to detail", text: "The finishing touches that make the difference." },
];

export default function OurStoryPage() {
  return (
    <>
      <PageHero
        eyebrow="Our story"
        title={
          <>
            Modern heritage,
            <br />
            <span className="italic text-green">made personal.</span>
          </>
        }
        description={SITE.description}
      />

      <section className="section-y">
        <PageContainer className="grid items-center gap-14 lg:grid-cols-12">
          <ImageReveal className="lg:col-span-6">
            <ImageSlot asset={MEDIA.story} label="Inside UPPER" className="aspect-[4/5] rounded-[var(--radius-md)]" />
          </ImageReveal>
          <div className="space-y-8 lg:col-span-5 lg:col-start-8">
            <SectionHeading eyebrow="Philosophy" title={<>UPPER YOUR HAIR,<br />UPPER YOUR STYLE.</>} />
            <Reveal className="space-y-5 text-charcoal-soft">
              <p>
                UPPER was built on a simple idea: a haircut should say something about the person wearing it. We
                combine the discipline of traditional barber craftsmanship with the freedom of contemporary style.
              </p>
              <p>
                That means listening first, cutting with intention and finishing with care — so that the person who
                leaves the chair looks, and feels, like the best version of themselves.
              </p>
              <p className="font-serif text-2xl italic text-green">Elevate your everyday look.</p>
            </Reveal>
          </div>
        </PageContainer>
      </section>

      <section className="section-y bg-beige/40">
        <PageContainer>
          <SectionHeading eyebrow="What we stand for" title="The UPPER standard." />
          <ol className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v, i) => (
              <li key={v.title} className="border-t border-charcoal/15 pt-6">
                <Reveal delay={(i % 3) * 0.06}>
                  <span className="font-serif text-lg text-green">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 font-serif text-3xl text-charcoal">{v.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{v.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </PageContainer>
      </section>

      <section className="section-y">
        <PageContainer className="text-center">
          <Reveal className="mx-auto max-w-3xl space-y-8">
            <p className="display-lg text-charcoal">Your next chapter starts in the chair.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/booking" size="lg">
                Book an appointment
              </ButtonLink>
              <ButtonLink href="/services" variant="outline" size="lg">
                View services
              </ButtonLink>
            </div>
          </Reveal>
        </PageContainer>
      </section>
    </>
  );
}
