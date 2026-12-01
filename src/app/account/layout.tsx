import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { NavItem } from "@/components/layout/dashboard-nav";
import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { requireUser } from "@/lib/data/auth";

export const metadata: Metadata = {
  title: { default: "My Account", template: "%s · My Account · UPPER" },
  robots: { index: false, follow: false },
};

const NAV: NavItem[] = [
  { href: "/account", label: "Overview", icon: "overview", exact: true },
  { href: "/account/bookings", label: "Bookings", icon: "bookings" },
  { href: "/account/membership", label: "Be Uppermate", icon: "membership" },
  { href: "/account/profile", label: "Profile", icon: "profile" },
];

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AccountGate>{children}</AccountGate>
    </Suspense>
  );
}

async function AccountGate({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  return (
    <DashboardShell
      title="Be Uppermate"
      items={NAV}
      user={{ name: user.profile?.full_name ?? "", email: user.email }}
      extraLink={user.profile?.role === "admin" ? { href: "/admin", label: "Admin" } : { href: "/booking", label: "Book now" }}
    >
      {children}
    </DashboardShell>
  );
}
