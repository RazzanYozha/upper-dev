import type { Metadata } from "next";
import { AiStudioExperience } from "@/components/ai-studio/ai-studio-experience";
import { PageContainer, PageHero } from "@/components/layout/section";
import { getHairstyles } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "AI Studio",
  description: "Know your face. Find your style. Live, on-device face-shape analysis with hair colour try-on and hairstyle recommendations from UPPER.",
  alternates: { canonical: "/ai-studio" },
};

export default async function AiStudioPage() {
  const hairstyles = await getHairstyles();
  return (
    <>
      <PageHero
        eyebrow="AI Studio · Live"
        title={
          <>
            KNOW YOUR FACE.
            <br />
            <span className="italic text-green">FIND YOUR STYLE.</span>
          </>
        }
        description="Discover hairstyles that complement your facial structure — analysed live, right on your device."
      />
      <section className="section-y">
        <PageContainer>
          <AiStudioExperience hairstyles={hairstyles} />
        </PageContainer>
      </section>
    </>
  );
}
