import type { Metadata } from "next";
import { logoutAction } from "@/app/(auth)/actions";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { ProfileForm } from "@/components/auth/profile-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/data/auth";

export const metadata: Metadata = { title: "Profile" };

export default async function AccountProfilePage() {
  const user = await requireUser("/account/profile");

  return (
    <>
      <DashboardHeader eyebrow="Profile" title="Your details" description="Your name and WhatsApp number are used to prefill bookings." />
      <div className="grid gap-10 xl:grid-cols-12">
        <section className="rounded-[var(--radius-md)] border border-beige bg-surface p-6 sm:p-8 xl:col-span-7">
          <ProfileForm fullName={user.profile?.full_name ?? ""} phone={user.profile?.phone ?? ""} email={user.email} />
        </section>
        <aside className="space-y-6 xl:col-span-5">
          <div className="rounded-[var(--radius-md)] border border-beige bg-surface p-6">
            <h2 className="font-serif text-2xl text-charcoal">Password</h2>
            <p className="mt-2 text-sm text-muted">We’ll email you a secure link to set a new password.</p>
            <ButtonLink href="/forgot-password" variant="outline" size="sm" className="mt-5">
              Change password
            </ButtonLink>
          </div>
          <div className="rounded-[var(--radius-md)] border border-beige bg-surface p-6">
            <h2 className="font-serif text-2xl text-charcoal">Sign out</h2>
            <p className="mt-2 text-sm text-muted">Sign out of UPPER on this device.</p>
            <form action={logoutAction} className="mt-5">
              <Button type="submit" variant="danger" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}
