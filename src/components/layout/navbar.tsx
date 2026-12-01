"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, UserRound, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { PRIMARY_NAV, SITE } from "@/config/site";
import { cn } from "@/lib/utils";

export function Navbar({ logoUrl }: { logoUrl?: string }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Close the mobile menu on navigation (render-time state sync, no effect needed).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 bg-ivory/90 backdrop-blur-md transition-shadow duration-500",
        (scrolled || open) && "shadow-[0_1px_0_var(--color-beige)]",
      )}
    >
      <nav aria-label="Primary" className="container-page flex h-20 items-center justify-between gap-6">
        <Link href="/" className="shrink-0" aria-label={`${SITE.name} — home`}>
          <Logo logoUrl={logoUrl} height={60} priority />
        </Link>

        <ul className="hidden items-center gap-10 lg:flex">
          {PRIMARY_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "group relative py-2 text-[0.8125rem] font-semibold uppercase tracking-[0.16em] transition-colors",
                  isActive(item.href) ? "text-green" : "text-charcoal hover:text-green",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "absolute inset-x-0 -bottom-0.5 h-px origin-left bg-green transition-transform duration-500 ease-[var(--ease-editorial)]",
                    isActive(item.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3">
          <ButtonLink href="/booking" size="sm" className="h-11 px-4 max-[359px]:hidden sm:px-5">
            Book Now
          </ButtonLink>
          <Link
            href="/account"
            aria-label="Account"
            className={cn(
              "flex size-11 items-center justify-center rounded-full border transition-colors",
              pathname.startsWith("/account")
                ? "border-green bg-green text-ivory"
                : "border-charcoal/15 text-charcoal hover:border-green hover:text-green",
            )}
          >
            <UserRound className="size-[18px]" strokeWidth={1.6} />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex size-11 items-center justify-center rounded-full text-charcoal lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="h-[calc(100dvh-5rem)] overflow-y-auto border-t border-beige bg-ivory lg:hidden"
          >
            <div className="container-page flex h-full flex-col py-10">
              <ul className="space-y-1">
                {[{ href: "/", label: "Home" }, ...PRIMARY_NAV].map((item, i) => (
                  <motion.li
                    key={item.href}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i, duration: 0.4 }}
                  >
                    <Link
                      href={item.href}
                      className={cn(
                        "block border-b border-beige py-4 font-serif text-4xl",
                        (item.href === "/" ? pathname === "/" : isActive(item.href)) ? "text-green" : "text-charcoal",
                      )}
                    >
                      {item.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
              <div className="mt-auto space-y-3 pt-10">
                <ButtonLink href="/booking" size="lg" className="w-full">
                  Book Now
                </ButtonLink>
                <ButtonLink href="/account" variant="outline" size="lg" className="w-full">
                  My Account
                </ButtonLink>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
