import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/env";
import { parseSettings, type BusinessSettings } from "@/lib/settings";
import { createPublicClient } from "@/lib/supabase/server";
import type { Barber, BarberSchedule, Hairstyle, Reward, Service } from "@/lib/types";
import { FALLBACK_HAIRSTYLES, FALLBACK_SERVICES } from "./fallback";

/**
 * Public, non-personal catalogue data. Cached with `'use cache'` so public pages
 * prerender into the static shell; admin mutations invalidate by tag.
 */
export const TAGS = {
  services: "services",
  barbers: "barbers",
  hairstyles: "hairstyles",
  settings: "settings",
  rewards: "rewards",
} as const;

function logError(scope: string, error: unknown) {
  console.error(`[catalog:${scope}]`, error instanceof Error ? error.message : error);
}

export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.services);
  if (!isSupabaseConfigured) return FALLBACK_SERVICES;

  const { data, error } = await createPublicClient()
    .from("services")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    logError("services", error);
    return [];
  }
  return data as Service[];
}

export interface BarberWithSchedule extends Barber {
  schedules: BarberSchedule[];
}

export async function getBarbers(): Promise<BarberWithSchedule[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.barbers);
  if (!isSupabaseConfigured) return [];

  const { data, error } = await createPublicClient()
    .from("barbers")
    .select("*, schedules:barber_schedules(*)")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    logError("barbers", error);
    return [];
  }
  return data as BarberWithSchedule[];
}

export async function getHairstyles(): Promise<Hairstyle[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.hairstyles);
  if (!isSupabaseConfigured) return FALLBACK_HAIRSTYLES;

  const { data, error } = await createPublicClient()
    .from("hairstyles")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    logError("hairstyles", error);
    return [];
  }
  return data as Hairstyle[];
}

export async function getSettings(): Promise<BusinessSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.settings);
  if (!isSupabaseConfigured) return parseSettings([]);

  const { data, error } = await createPublicClient().from("business_settings").select("setting_key, setting_value");
  if (error) {
    logError("settings", error);
    return parseSettings([]);
  }
  return parseSettings(data ?? []);
}

export async function getActiveRewards(): Promise<Reward[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.rewards);
  if (!isSupabaseConfigured) return [];

  const { data, error } = await createPublicClient()
    .from("rewards")
    .select("*")
    .eq("is_active", true)
    .order("required_points", { ascending: true });
  if (error) {
    logError("rewards", error);
    return [];
  }
  return data as Reward[];
}
