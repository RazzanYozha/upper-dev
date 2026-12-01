import "server-only";
import { createClient } from "@/lib/supabase/server";
import type {
  AuditLog,
  Barber,
  BarberSchedule,
  BookingStatus,
  BookingWithDetails,
  Hairstyle,
  Membership,
  PointTransaction,
  Profile,
  Reward,
  RewardRedemption,
  Service,
} from "@/lib/types";
import { addDays, todayInBusinessTz } from "@/lib/utils";
import { requireAdmin } from "./auth";

/**
 * Admin-only reads. Every function re-verifies the admin role (Data Access Layer)
 * and RLS independently restricts these tables to admins.
 */
async function db() {
  await requireAdmin();
  return createClient();
}

export interface AdminStats {
  total: number;
  today: number;
  pending: number;
  confirmed: number;
  completed: number;
  revenue: number;
  daily: Array<{ date: string; count: number }>;
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = await db();
  const today = todayInBusinessTz();
  const from = addDays(today, -13);

  const count = async (filter: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const { count: c } = await filter(base());
    return c ?? 0;
  };
  function base() {
    return supabase.from("bookings").select("id", { count: "exact", head: true });
  }

  const [total, todayCount, pending, confirmed, completed, revenueRows, recent] = await Promise.all([
    count((q) => q),
    count((q) => q.eq("appointment_date", today).neq("status", "cancelled")),
    count((q) => q.eq("status", "pending")),
    count((q) => q.eq("status", "confirmed")),
    count((q) => q.eq("status", "completed")),
    supabase.from("bookings").select("total_price").eq("status", "completed").eq("payment_status", "paid"),
    supabase.from("bookings").select("appointment_date").gte("appointment_date", from).lte("appointment_date", today).neq("status", "cancelled"),
  ]);

  const revenue = (revenueRows.data ?? []).reduce((sum, r) => sum + (r.total_price as number), 0);
  const counts = new Map<string, number>();
  for (const r of recent.data ?? []) counts.set(r.appointment_date as string, (counts.get(r.appointment_date as string) ?? 0) + 1);
  const daily = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(from, i);
    return { date, count: counts.get(date) ?? 0 };
  });

  return { total, today: todayCount, pending, confirmed, completed, revenue, daily };
}

export interface BookingFilters {
  status?: BookingStatus;
  date?: string;
  q?: string;
}

export async function getAdminBookings(filters: BookingFilters, limit = 200): Promise<BookingWithDetails[]> {
  const supabase = await db();
  let query = supabase
    .from("bookings")
    .select("*, barber:barbers(id, name), booking_items(*)")
    .order("appointment_date", { ascending: false })
    .order("start_time", { ascending: false })
    .limit(limit);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.date) query = query.eq("appointment_date", filters.date);
  if (filters.q) {
    // Strip characters that have meaning in PostgREST filter syntax.
    const q = filters.q.replace(/[%,()*\\]/g, " ").trim().slice(0, 60);
    if (q) query = query.or(`customer_name.ilike.%${q}%,customer_phone.ilike.%${q}%,reference.ilike.%${q}%,customer_email.ilike.%${q}%`);
  }
  const { data, error } = await query;
  if (error) throw new Error("BOOKINGS_UNAVAILABLE");
  return (data ?? []) as BookingWithDetails[];
}

export async function getTodaysBookings(): Promise<BookingWithDetails[]> {
  const supabase = await db();
  const { data } = await supabase
    .from("bookings")
    .select("*, barber:barbers(id, name), booking_items(*)")
    .eq("appointment_date", todayInBusinessTz())
    .in("status", ["pending", "confirmed"])
    .order("start_time");
  return (data ?? []) as BookingWithDetails[];
}

export async function getAllServices(): Promise<Service[]> {
  const supabase = await db();
  const { data } = await supabase.from("services").select("*").order("category").order("sort_order");
  return (data ?? []) as Service[];
}

export async function getAllBarbers(): Promise<Array<Barber & { schedules: BarberSchedule[] }>> {
  const supabase = await db();
  const { data } = await supabase.from("barbers").select("*, schedules:barber_schedules(*)").order("sort_order").order("created_at");
  return (data ?? []) as Array<Barber & { schedules: BarberSchedule[] }>;
}

export async function getAllRewards(): Promise<Reward[]> {
  const supabase = await db();
  const { data } = await supabase.from("rewards").select("*").order("required_points");
  return (data ?? []) as Reward[];
}

export async function getAllHairstyles(): Promise<Hairstyle[]> {
  const supabase = await db();
  const { data } = await supabase.from("hairstyles").select("*").order("sort_order");
  return (data ?? []) as Hairstyle[];
}

export interface CustomerRow extends Profile {
  membership: Pick<Membership, "id" | "member_code" | "points_balance" | "status" | "joined_at"> | null;
  booking_count: number;
}

export async function getCustomers(q?: string): Promise<CustomerRow[]> {
  const supabase = await db();
  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(300);
  if (q) {
    const term = q.replace(/[%,()*\\]/g, " ").trim().slice(0, 60);
    if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  }
  const { data: profiles } = await query;
  const ids = (profiles ?? []).map((p) => p.id as string);
  if (ids.length === 0) return [];

  const [{ data: memberships }, { data: bookings }] = await Promise.all([
    supabase.from("memberships").select("id, user_id, member_code, points_balance, status, joined_at").in("user_id", ids),
    supabase.from("bookings").select("user_id").in("user_id", ids),
  ]);
  const byUser = new Map((memberships ?? []).map((m) => [m.user_id as string, m]));
  const counts = new Map<string, number>();
  for (const b of bookings ?? []) counts.set(b.user_id as string, (counts.get(b.user_id as string) ?? 0) + 1);

  return (profiles as Profile[]).map((p) => ({
    ...p,
    membership: (byUser.get(p.id) as CustomerRow["membership"]) ?? null,
    booking_count: counts.get(p.id) ?? 0,
  }));
}

export async function getCustomerDetail(id: string) {
  const supabase = await db();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!profile) return null;
  const [{ data: membership }, { data: bookings }] = await Promise.all([
    supabase.from("memberships").select("*").eq("user_id", id).maybeSingle(),
    supabase
      .from("bookings")
      .select("*, barber:barbers(id, name), booking_items(*)")
      .eq("user_id", id)
      .order("appointment_date", { ascending: false })
      .limit(100),
  ]);
  let transactions: PointTransaction[] = [];
  let redemptions: RewardRedemption[] = [];
  if (membership) {
    const [t, r] = await Promise.all([
      supabase.from("point_transactions").select("*").eq("membership_id", membership.id).order("created_at", { ascending: false }).limit(100),
      supabase.from("reward_redemptions").select("*").eq("membership_id", membership.id).order("created_at", { ascending: false }),
    ]);
    transactions = (t.data ?? []) as PointTransaction[];
    redemptions = (r.data ?? []) as RewardRedemption[];
  }
  return {
    profile: profile as Profile,
    membership: membership as Membership | null,
    bookings: (bookings ?? []) as BookingWithDetails[],
    transactions,
    redemptions,
  };
}

export interface MemberRow extends Membership {
  profile: Pick<Profile, "full_name" | "email" | "phone"> | null;
}

export async function getMembers(): Promise<MemberRow[]> {
  const supabase = await db();
  const { data: memberships } = await supabase.from("memberships").select("*").order("joined_at", { ascending: false }).limit(500);
  const ids = (memberships ?? []).map((m) => m.user_id as string);
  const { data: profiles } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email, phone").in("id", ids)
    : { data: [] };
  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));
  return ((memberships ?? []) as Membership[]).map((m) => ({ ...m, profile: (byId.get(m.user_id) as MemberRow["profile"]) ?? null }));
}

export async function getRecentTransactions(limit = 50): Promise<Array<PointTransaction & { member_code: string | null }>> {
  const supabase = await db();
  const { data } = await supabase
    .from("point_transactions")
    .select("*, membership:memberships(member_code)")
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as Array<PointTransaction & { membership: { member_code: string } | null }>).map((t) => ({
    ...t,
    member_code: t.membership?.member_code ?? null,
  }));
}

export async function getRedemptions(): Promise<Array<RewardRedemption & { member_code: string | null }>> {
  const supabase = await db();
  const { data } = await supabase
    .from("reward_redemptions")
    .select("*, membership:memberships(member_code)")
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<RewardRedemption & { membership: { member_code: string } | null }>).map((r) => ({
    ...r,
    member_code: r.membership?.member_code ?? null,
  }));
}

export async function getAuditLogs(limit = 30): Promise<AuditLog[]> {
  const supabase = await db();
  const { data } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as AuditLog[];
}
