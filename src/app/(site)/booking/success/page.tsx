import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/section";
import { BookingSuccess } from "@/components/booking/booking-success";

export const metadata: Metadata = {
  title: "Booking Request Received",
  robots: { index: false, follow: false },
};

export default function BookingSuccessPage() {
  return (
    <section className="pb-24 pt-32 md:pt-40">
      <PageContainer className="max-w-3xl">
        <BookingSuccess />
      </PageContainer>
    </section>
  );
}
