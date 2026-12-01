import Link from "next/link";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/(auth)/actions";
import { Logo } from "@/components/brand/logo";
import { DashboardNav, type NavItem } from "./dashboard-nav";

/** Shared chrome for the customer and admin dashboards. */
export function DashboardShell({
  title,
  items,
  user,
  children,
  extraLink,
}: {
  title: string;
  items: NavItem[];
  user: { name: string; email: string };
  children: ReactNode;
  extraLink?: { href: string; label: string };
}) {
  return (
    <div className="min-h-svh bg-ivory">
      <header className="sticky top-0 z-40 border-b border-beige bg-ivory/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <Link href="/" aria-label="Back to website">
              <Logo height={44} />
            </Link>
            <span className="hidden h-6 w-px bg-beige-deep sm:block" aria-hidden />
            <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-muted sm:block">{title}</span>
          </div>
          <div className="flex items-center gap-2">
            {extraLink && (
              <Link href={extraLink.href} className="hidden rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-green hover:bg-beige/70 sm:block">
                {extraLink.label}
              </Link>
            )}
            <div className="hidden text-right md:block">
              <p className="text-sm font-semibold leading-tight text-charcoal">{user.name || "Member"}</p>
              <p className="text-xs text-muted">{user.email}</p>
            </div>
            <form action={logoutAction}>
              <button type="submit" className="flex size-10 items-center justify-center rounded-full text-charcoal hover:bg-beige/70" aria-label="Sign out" title="Sign out">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="lg:grid lg:grid-cols-[248px_1fr]">
        <DashboardNav items={items} />
        <main id="main" className="min-w-0 px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}

export function DashboardHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-3">
        {eyebrow && <p className="eyebrow text-green">{eyebrow}</p>}
        <h1 className="font-serif text-4xl font-medium leading-tight text-charcoal sm:text-5xl">{title}</h1>
        {description && <p className="max-w-2xl text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
