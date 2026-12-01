import type { Metadata } from "next";
import { BarberManager } from "@/components/admin/barber-manager";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { getAllBarbers } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";

export const metadata: Metadata = { title: "Barbers" };

export default async function AdminBarbersPage() {
  await requireAdmin();
  const barbers = await getAllBarbers();
  return (
    <>
      <DashboardHeader eyebrow="Admin" title="Barbers" description="Profiles, photos and weekly working schedules. Deactivated barbers are hidden from the site and booking." />
      <BarberManager barbers={barbers} />
    </>
  );
}
