import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { NavItem } from "@/components/layout/dashboard-nav";
import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { requireAdmin } from "@/lib/data/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · UPPER" },
  robots: { index: false, follow: false },
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "overview", exact: true },
  { href: "/admin/bookings", label: "Bookings", icon: "bookings" },
  { href: "/admin/services", label: "Services", icon: "services" },
  { href: "/admin/barbers", label: "Barbers", icon: "barbers" },
  { href: "/admin/customers", label: "Customers", icon: "customers" },
  { href: "/admin/memberships", label: "Memberships", icon: "membership" },
  { href: "/admin/rewards", label: "Rewards", icon: "rewards" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      {/* Admin pages are always request-time (per-user, per-record): mark it explicitly. */}
      <Suspense>
        <DynamicMarker />
      </Suspense>
      <Suspense fallback={<DashboardSkeleton />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </>
  );
}

async function DynamicMarker() {
  await connection();
  return null;
}

/** Server-side role gate; non-admins get a 404. Each page and action re-checks. */
async function AdminGate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <DashboardShell
      title="Admin"
      items={NAV}
      user={{ name: admin.profile?.full_name ?? "", email: admin.email }}
      extraLink={{ href: "/account", label: "My account" }}
    >
      {children}
    </DashboardShell>
  );
}
