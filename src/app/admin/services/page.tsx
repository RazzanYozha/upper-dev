import type { Metadata } from "next";
import { ServiceManager } from "@/components/admin/service-manager";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { getAllServices } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";

export const metadata: Metadata = { title: "Services" };

export default async function AdminServicesPage() {
  await requireAdmin();
  const services = await getAllServices();
  return (
    <>
      <DashboardHeader
        eyebrow="Admin"
        title="Services"
        description="Prices are stored as whole Rupiah. Existing bookings keep their price snapshot when you change a price."
      />
      <ServiceManager services={services} />
    </>
  );
}
