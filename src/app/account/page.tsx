import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { HairstyleThumb } from "@/components/ai-studio/cards";
import { CustomerBookingList } from "@/components/booking/customer-booking-list";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { MembershipCard } from "@/components/membership/membership-card";
import { PointsBalance, TransactionHistory } from "@/components/membership/points";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Notice } from "@/components/ui/primitives";
import { CATEGORY_META } from "@/config/site";
import { getMyBookings, getMyFavoriteHairstyles, getMyMembership, getMyPointTransactions } from "@/lib/data/account";
import { requireUser } from "@/lib/data/auth";
import { todayInBusinessTz } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

export default async function AccountOverviewPage(props: PageProps<"/account">) {
  const user = await requireUser("/account");
  const [params, membership, bookings, transactions, favorites] = await Promise.all([
    props.searchParams,
    getMyMembership(),
    getMyBookings(50),
    getMyPointTransactions(5),
    getMyFavoriteHairstyles(),
  ]);

  const today = todayInBusinessTz();
  const upcoming = bookings
    .filter((b) => (b.status === "pending" || b.status === "confirmed") && b.appointment_date >= today)
    .sort((a, b) => `${a.appointment_date}${a.start_time}`.localeCompare(`${b.appointment_date}${b.start_time}`));
  const completedVisits = bookings.filter((b) => b.status === "completed").length;
  const firstName = (user.profile?.full_name || "there").split(" ")[0];

  return (
    <>
      <DashboardHeader
        eyebrow="Welcome back"
        title={`Hello, ${firstName}.`}
        action={<ButtonLink href="/booking">Book an appointment</ButtonLink>}
      />

      {params.welcome && <Notice tone="green" className="mb-8">Welcome, Uppermate. Your free UPPER membership is active.</Notice>}
      {params.password === "updated" && <Notice tone="green" className="mb-8">Your password has been updated.</Notice>}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          {membership ? (
            <MembershipCard name={user.profile?.full_name || user.email} memberCode={membership.member_code} since={membership.joined_at} status={membership.status} />
          ) : (
            <Notice tone="warning">Your membership record could not be found. Please contact the barbershop.</Notice>
          )}
        </div>
        <div className="grid gap-6 sm:grid-cols-2 xl:col-span-7">
          <PointsBalance balance={membership?.points_balance ?? 0} caption="Available balance" />
          <div className="rounded-[var(--radius-md)] border border-beige bg-surface p-6">
            <p className="eyebrow text-muted">Completed visits</p>
            <p className="mt-3 font-sans text-5xl font-semibold tabular-nums text-charcoal">{completedVisits}</p>
            <Link href="/account/bookings" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-green hover:underline">
              Booking history <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="mb-5 font-serif text-3xl text-charcoal">Upcoming appointments</h2>
        <CustomerBookingList bookings={upcoming.slice(0, 3)} emptyTitle="No upcoming appointments" />
      </section>

      <div className="mt-14 grid gap-10 xl:grid-cols-2">
        <section>
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="font-serif text-3xl text-charcoal">Recent activity</h2>
            <Link href="/account/membership" className="text-sm font-semibold text-green hover:underline">All points</Link>
          </div>
          <TransactionHistory transactions={transactions} compact />
        </section>

        <section>
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="font-serif text-3xl text-charcoal">Favourite styles</h2>
            <Link href="/ai-studio" className="text-sm font-semibold text-green hover:underline">AI Studio</Link>
          </div>
          {favorites.length === 0 ? (
            <EmptyState icon={Heart} title="No saved styles" description="Save looks you like in AI Studio to keep them here." />
          ) : (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {favorites.map(({ hairstyle }) => (
                <li key={hairstyle.id} className="overflow-hidden rounded-[var(--radius-md)] border border-beige bg-surface">
                  <HairstyleThumb style={hairstyle} className="aspect-square" />
                  <div className="p-3">
                    <p className="truncate text-sm font-semibold text-charcoal">{hairstyle.name}</p>
                    <Link
                      href={`/booking?category=${hairstyle.service_category}&hairstyle=${hairstyle.id}&look=${encodeURIComponent(hairstyle.name)}`}
                      className="text-xs font-semibold text-green hover:underline"
                    >
                      Book · {CATEGORY_META[hairstyle.service_category].label}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
