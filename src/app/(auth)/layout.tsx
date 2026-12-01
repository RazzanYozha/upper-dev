import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import Image from "next/image";
import { MODEL_PHOTO } from "@/config/media";
import { SITE } from "@/config/site";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <Link href="/" className="w-fit" aria-label={`${SITE.name} — home`}>
          <Logo height={72} priority />
        </Link>
        <main id="main" className="flex flex-1 items-center py-12">
          <div className="mx-auto w-full max-w-md">{children}</div>
        </main>
        <p className="text-xs text-muted">© {SITE.name}</p>
      </div>
      <aside className="relative hidden overflow-hidden bg-ivory-dim lg:block" aria-hidden>
        <Image src={MODEL_PHOTO.src} alt="" fill sizes="50vw" className="object-cover object-[50%_25%] opacity-45 mix-blend-luminosity" />
        <div className="absolute inset-0 bg-gradient-to-t from-ivory-dim via-ivory-dim/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-16 text-charcoal">
          <p className="eyebrow text-charcoal/70">Be Uppermate</p>
          <p className="display-lg mt-5">MORE THAN JUST A MEMBER.</p>
          <p className="mt-5 max-w-sm text-charcoal/75">Your grooming journey deserves more.</p>
        </div>
      </aside>
    </div>
  );
}
