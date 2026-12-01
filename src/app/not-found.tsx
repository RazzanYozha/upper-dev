import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-svh flex-col items-center justify-center gap-8 px-6 text-center">
      <Link href="/" aria-label="UPPER Barbershop — home"><Logo height={112} /></Link>
      <p className="eyebrow text-muted">404</p>
      <h1 className="display-lg text-charcoal">This page isn’t here.</h1>
      <p className="lede max-w-md">The page you’re looking for doesn’t exist or you don’t have access to it.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Back to home</ButtonLink>
        <ButtonLink href="/services" variant="outline">View services</ButtonLink>
      </div>
    </main>
  );
}
