import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { BookingWithDetails, Hairstyle, Membership, PointTransaction, RewardRedemption } from "@/lib/types";
import { getSessionUser } from "./auth";

/**
 * Customer-scoped reads. Each resolves the current user itself (never accepts a
 * user id from the caller) and RLS additionally restricts rows to that user.
 */

async function ctx() {
  const user = await getSessionUser();
  if (!user) throw new Error("AUTH_REQUIRED");
  return { user, supabase: await createClient() };
}

export async function getMyMembership(): Promise<Membership | null> {
  const { user, supabase } = await ctx();
  const { data } = await supabase.from("memberships").select("*").eq("user_id", user.id).maybeSingle();
  return (data as Membership | null) ?? null;
}

export async function getMyBookings(limit = 100): Promise<BookingWithDetails[]> {
  const { user, supabase } = await ctx();
  const { data, error } = await supabase
    .from("bookings")
    .select("*, barber:barbers(id, name), booking_items(*)")
    .eq("user_id", user.id)
    .order("appointment_date", { ascending: false })
    .order("start_time", { ascending: false })
    .limit(limit);
  if (error) throw new Error("BOOKINGS_UNAVAILABLE");
  return (data ?? []) as BookingWithDetails[];
}

export async function getMyPointTransactions(limit = 50): Promise<PointTransaction[]> {
  const membership = await getMyMembership();
  if (!membership) return [];
  const { supabase } = await ctx();
  const { data } = await supabase
    .from("point_transactions")
    .select("*")
    .eq("membership_id", membership.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as PointTransaction[];
}

export async function getMyRedemptions(): Promise<RewardRedemption[]> {
  const membership = await getMyMembership();
  if (!membership) return [];
  const { supabase } = await ctx();
  const { data } = await supabase
    .from("reward_redemptions")
    .select("*")
    .eq("membership_id", membership.id)
    .order("created_at", { ascending: false });
  return (data ?? []) as RewardRedemption[];
}

export async function getMyFavoriteHairstyles(): Promise<Array<{ created_at: string; hairstyle: Hairstyle }>> {
  const { user, supabase } = await ctx();
  const { data } = await supabase
    .from("favorite_hairstyles")
    .select("created_at, hairstyle:hairstyles(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return ((data ?? []) as unknown as Array<{ created_at: string; hairstyle: Hairstyle | null }>).filter(
    (f): f is { created_at: string; hairstyle: Hairstyle } => Boolean(f.hairstyle),
  );
}
