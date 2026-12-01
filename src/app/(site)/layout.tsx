import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { getSettings } from "@/lib/data/catalog";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  return (
    <>
      <Navbar logoUrl={settings.business_profile.logo_url} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
