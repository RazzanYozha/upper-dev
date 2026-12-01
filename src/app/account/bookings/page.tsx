import type { Metadata } from "next";
import { CustomerBookingList } from "@/components/booking/customer-booking-list";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { ButtonLink } from "@/components/ui/button";
import { getMyBookings } from "@/lib/data/account";
import { requireUser } from "@/lib/data/auth";
import { todayInBusinessTz } from "@/lib/utils";

export const metadata: Metadata = { title: "Booking history" };

export default async function AccountBookingsPage() {
  await requireUser("/account/bookings");
  const bookings = await getMyBookings(200);
  const today = todayInBusinessTz();

  const upcoming = bookings
    .filter((b) => (b.status === "pending" || b.status === "confirmed") && b.appointment_date >= today)
    .reverse();
  const past = bookings.filter((b) => !upcoming.includes(b));

  return (
    <>
      <DashboardHeader
        eyebrow="Bookings"
        title="Booking history"
        description="Pending requests are reviewed and confirmed by the barbershop. To change an appointment, contact us on WhatsApp."
        action={<ButtonLink href="/booking">New booking</ButtonLink>}
      />
      <section className="space-y-5">
        <h2 className="font-serif text-3xl text-charcoal">Upcoming</h2>
        <CustomerBookingList bookings={upcoming} emptyTitle="No upcoming appointments" />
      </section>
      <section className="mt-14 space-y-5">
        <h2 className="font-serif text-3xl text-charcoal">Past & cancelled</h2>
        <CustomerBookingList bookings={past} emptyTitle="No past bookings" />
      </section>
    </>
  );
}
