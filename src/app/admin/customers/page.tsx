import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { getCustomers } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

export default async function AdminCustomersPage(props: PageProps<"/admin/customers">) {
  await requireAdmin();
  const params = await props.searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 60) : undefined;
  const customers = await getCustomers(q);

  return (
    <>
      <DashboardHeader eyebrow="Admin" title="Customers" description="Registered members. Guest bookings appear under Bookings." />
      <form method="get" role="search" className="mb-6 flex gap-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name, email or phone"
          aria-label="Search customers"
          className="h-11 w-full max-w-md rounded-[var(--radius-sm)] border border-beige-deep bg-surface px-3 text-sm focus:border-green focus:outline-none"
        />
        <Button type="submit" size="sm" className="h-11">Search</Button>
      </form>

      {customers.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-beige bg-surface">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-beige text-[0.6875rem] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Member ID</th>
                <th className="px-4 py-3 text-right font-semibold">Points</th>
                <th className="px-4 py-3 text-right font-semibold">Bookings</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-beige/30">
                  <td className="px-4 py-3">
                    <Link href={`/admin/customers/${c.id}`} className="font-semibold text-charcoal hover:text-green">{c.full_name || "Unnamed"}</Link>
                    <p className="text-xs text-muted">{c.email}{c.phone ? ` · ${c.phone}` : ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs">{c.membership?.member_code ?? "—"}</span>
                    {c.role === "admin" && <Badge tone="solid" className="ml-2">Admin</Badge>}
                    {c.membership?.status === "suspended" && <Badge tone="danger" className="ml-2">Suspended</Badge>}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.membership?.points_balance.toLocaleString("id-ID") ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.booking_count}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
