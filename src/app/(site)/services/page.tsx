import type { Metadata } from "next";
import { Scissors } from "lucide-react";
import { PageContainer, PageHero, SectionHeading } from "@/components/layout/section";
import { Reveal } from "@/components/motion/reveal";
import { InteractiveModel } from "@/components/services/interactive-model";
import { PricingCard } from "@/components/services/pricing-card";
import { EmptyState } from "@/components/ui/primitives";
import { CATEGORY_META } from "@/config/site";
import { getServices } from "@/lib/data/catalog";
import { groupServices } from "@/lib/services";
import { SERVICE_CATEGORIES } from "@/lib/types";

export const metadata: Metadata = {
  title: "Services & Pricing",
  description:
    "Haircut, grooming, colouring and texture services at UPPER Barbershop. Basic, Premium and Executive cuts for adults and kids, beard grooming, colouring, perming and DownPerm.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const services = await getServices();
  const groups = groupServices(services);

  return (
    <>
      <PageHero
        eyebrow="Services & pricing"
        title={
          <>
            Grooming, considered
            <br />
            <span className="italic text-green">from every angle.</span>
          </>
        }
        description="Select an area on the model to explore the related services, or browse the full catalogue below. All prices in Indonesian Rupiah."
      />

      <section className="section-y">
        <PageContainer>
          <InteractiveModel groups={groups} variant="full" />
        </PageContainer>
      </section>

      <section className="section-y border-t border-beige bg-beige/35">
        <PageContainer className="space-y-24">
          {services.length === 0 && (
            <EmptyState
              icon={Scissors}
              title="Service catalogue unavailable"
              description="The service list could not be loaded right now. Please try again shortly."
            />
          )}
          {SERVICE_CATEGORIES.map((category) =>
            groups[category].length === 0 ? null : (
              <div key={category} id={CATEGORY_META[category].anchor} className="scroll-mt-28">
                <SectionHeading eyebrow={CATEGORY_META[category].region} title={CATEGORY_META[category].label} description={CATEGORY_META[category].summary} />
                <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {groups[category].map((group, i) => (
                    <Reveal key={group.key} delay={i * 0.06} className="h-full">
                      <PricingCard group={group} />
                    </Reveal>
                  ))}
                </div>
              </div>
            ),
          )}
        </PageContainer>
      </section>
    </>
  );
}
