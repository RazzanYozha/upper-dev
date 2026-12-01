"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { mapDbError } from "@/lib/booking";
import { getAdminOrNull } from "@/lib/data/auth";
import { TAGS } from "@/lib/data/catalog";
import { SETTINGS_SCHEMAS, type SettingKey } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  adjustPointsSchema,
  barberFormSchema,
  rewardFormSchema,
  scheduleSchema,
  serviceFormSchema,
} from "@/lib/validation/admin";
import { uuid } from "@/lib/validation/booking";

/**
 * Admin mutations. Every action:
 *   1. re-verifies the admin role server-side,
 *   2. validates input with Zod,
 *   3. writes through the user's session (RLS enforces admin access again),
 *   4. records an audit log entry, and
 *   5. refreshes the affected public cache tags.
 */

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function adminContext() {
  const admin = await getAdminOrNull();
  if (!admin) return null;
  return { admin, supabase: await createClient() };
}

const FORBIDDEN: NonNullable<ActionState> = { ok: false, message: "You do not have permission to do that." };

async function audit(supabase: Supabase, adminId: string, action: string, entityType: string, entityId: string | null, details?: Record<string, unknown>) {
  await supabase.from("audit_logs").insert({ admin_id: adminId, action, entity_type: entityType, entity_id: entityId, details: details ?? null });
  refresh(); // re-render the current admin page with fresh data
}

function invalid(error: z.ZodError): ActionState {
  return { ok: false, message: "Please check the highlighted fields.", fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]> };
}

/** Uploads an optional image from the form to the public `media` bucket. */
async function uploadImage(supabase: Supabase, file: FormDataEntryValue | null, folder: string): Promise<{ url: string | null; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return { url: null };
  if (!IMAGE_TYPES.includes(file.type as (typeof IMAGE_TYPES)[number])) return { url: null, error: "Image must be JPEG, PNG, WebP or AVIF." };
  if (file.size > MAX_IMAGE_BYTES) return { url: null, error: "Image must be 5 MB or smaller." };

  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { url: null, error: "Image upload failed. Check that the storage bucket exists." };
  return { url: supabase.storage.from("media").getPublicUrl(path).data.publicUrl };
}

/* ------------------------------------------------------------------ Services */

export async function saveServiceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return FORBIDDEN;
  const parsed = serviceFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);

  const { id, ...values } = parsed.data;
  const image = await uploadImage(ctx.supabase, formData.get("image"), "services");
  if (image.error) return { ok: false, message: image.error };
  const row = { ...values, ...(image.url ? { image_url: image.url } : {}) };
  if (formData.get("remove_image") === "on") Object.assign(row, { image_url: null });

  const result = id
    ? await ctx.supabase.from("services").update(row).eq("id", id).select("id").single()
    : await ctx.supabase.from("services").insert(row).select("id").single();

  if (result.error) {
    return {
      ok: false,
      message: result.error.code === "23505" ? "A service with this name and target already exists." : "Could not save the service.",
    };
  }
  await audit(ctx.supabase, ctx.admin.id, id ? "service.update" : "service.create", "service", result.data.id, { name: values.name, price: values.price, is_active: values.is_active });
  updateTag(TAGS.services);
  return { ok: true, message: id ? "Service updated." : "Service created." };
}

export async function toggleServiceAction(id: string, isActive: boolean): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx || !uuid.safeParse(id).success) return FORBIDDEN;
  const { error } = await ctx.supabase.from("services").update({ is_active: isActive }).eq("id", id);
  if (error) return { ok: false, message: "Could not update the service." };
  await audit(ctx.supabase, ctx.admin.id, isActive ? "service.activate" : "service.deactivate", "service", id);
  updateTag(TAGS.services);
  return { ok: true, message: isActive ? "Service activated." : "Service deactivated." };
}

/* ------------------------------------------------------------------- Barbers */

export async function saveBarberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return FORBIDDEN;
  const parsed = barberFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);

  let schedule: z.infer<typeof scheduleSchema>;
  try {
    const s = scheduleSchema.safeParse(JSON.parse(String(formData.get("schedule") ?? "[]")));
    if (!s.success) return { ok: false, message: s.error.issues[0]?.message ?? "Please check the working schedule." };
    schedule = s.data;
  } catch {
    return { ok: false, message: "Please check the working schedule." };
  }

  const { id, ...values } = parsed.data;
  const photo = await uploadImage(ctx.supabase, formData.get("photo"), "barbers");
  if (photo.error) return { ok: false, message: photo.error };
  const row = { ...values, ...(photo.url ? { photo_url: photo.url } : {}) };
  if (formData.get("remove_photo") === "on") Object.assign(row, { photo_url: null });

  const result = id
    ? await ctx.supabase.from("barbers").update(row).eq("id", id).select("id").single()
    : await ctx.supabase.from("barbers").insert(row).select("id").single();
  if (result.error) return { ok: false, message: "Could not save the barber." };
  const barberId = result.data.id as string;

  // Replace the weekly schedule: available days are upserted, unavailable days removed.
  const available = schedule.filter((d) => d.is_available);
  const unavailableDays = schedule.filter((d) => !d.is_available).map((d) => d.day_of_week);
  if (available.length) {
    const { error } = await ctx.supabase
      .from("barber_schedules")
      .upsert(available.map((d) => ({ barber_id: barberId, ...d })), { onConflict: "barber_id,day_of_week" });
    if (error) return { ok: false, message: "Barber saved, but the schedule could not be updated." };
  }
  if (unavailableDays.length) {
    await ctx.supabase.from("barber_schedules").delete().eq("barber_id", barberId).in("day_of_week", unavailableDays);
  }

  await audit(ctx.supabase, ctx.admin.id, id ? "barber.update" : "barber.create", "barber", barberId, {
    name: values.name,
    is_active: values.is_active,
    working_days: available.map((d) => d.day_of_week),
  });
  updateTag(TAGS.barbers);
  return { ok: true, message: id ? "Barber updated." : "Barber added." };
}

export async function toggleBarberAction(id: string, isActive: boolean): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx || !uuid.safeParse(id).success) return FORBIDDEN;
  const { error } = await ctx.supabase.from("barbers").update({ is_active: isActive }).eq("id", id);
  if (error) return { ok: false, message: "Could not update the barber." };
  await audit(ctx.supabase, ctx.admin.id, isActive ? "barber.activate" : "barber.deactivate", "barber", id);
  updateTag(TAGS.barbers);
  return { ok: true, message: isActive ? "Barber activated." : "Barber deactivated." };
}

/* ------------------------------------------------------------------- Rewards */

export async function saveRewardAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return FORBIDDEN;
  const parsed = rewardFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...values } = parsed.data;

  const result = id
    ? await ctx.supabase.from("rewards").update(values).eq("id", id).select("id").single()
    : await ctx.supabase.from("rewards").insert(values).select("id").single();
  if (result.error) return { ok: false, message: "Could not save the reward." };

  await audit(ctx.supabase, ctx.admin.id, id ? "reward.update" : "reward.create", "reward", result.data.id, values);
  updateTag(TAGS.rewards);
  return { ok: true, message: id ? "Reward updated." : "Reward created." };
}

export async function toggleRewardAction(id: string, isActive: boolean): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx || !uuid.safeParse(id).success) return FORBIDDEN;
  const { error } = await ctx.supabase.from("rewards").update({ is_active: isActive }).eq("id", id);
  if (error) return { ok: false, message: "Could not update the reward." };
  await audit(ctx.supabase, ctx.admin.id, isActive ? "reward.activate" : "reward.deactivate", "reward", id);
  updateTag(TAGS.rewards);
  return { ok: true, message: isActive ? "Reward activated." : "Reward deactivated." };
}

/* ------------------------------------------------------- Points & redemptions */

export async function adjustPointsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return FORBIDDEN;
  const parsed = adjustPointsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);

  // The DB function writes the ledger entry and the audit record in one transaction.
  const { error } = await ctx.supabase.rpc("admin_adjust_points", {
    p_membership_id: parsed.data.membership_id,
    p_points: parsed.data.points,
    p_reason: parsed.data.reason,
  });
  if (error) return { ok: false, message: mapDbError(error).message };
  refresh();
  return { ok: true, message: `Adjusted ${parsed.data.points > 0 ? "+" : ""}${parsed.data.points} points.` };
}

export async function updateRedemptionAction(id: string, status: "fulfilled" | "cancelled"): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx || !uuid.safeParse(id).success) return FORBIDDEN;
  const { error } = await ctx.supabase.rpc("admin_update_redemption", { p_redemption_id: id, p_status: status });
  if (error) return { ok: false, message: mapDbError(error).message };
  refresh();
  return { ok: true, message: status === "fulfilled" ? "Marked as fulfilled." : "Redemption cancelled and points returned." };
}

export async function setMembershipStatusAction(id: string, status: "active" | "suspended"): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx || !uuid.safeParse(id).success) return FORBIDDEN;
  const { error } = await ctx.supabase.from("memberships").update({ status }).eq("id", id);
  if (error) return { ok: false, message: "Could not update the membership." };
  await audit(ctx.supabase, ctx.admin.id, `membership.${status}`, "membership", id);
  return { ok: true, message: status === "active" ? "Membership reactivated." : "Membership suspended." };
}

/* ------------------------------------------------------------------ Bookings */

export async function updateBookingNotesAction(id: string, notes: string): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx || !uuid.safeParse(id).success) return FORBIDDEN;
  const clean = notes.trim().slice(0, 1000) || null;
  const { error } = await ctx.supabase.from("bookings").update({ notes: clean }).eq("id", id);
  if (error) return { ok: false, message: "Could not save notes." };
  await audit(ctx.supabase, ctx.admin.id, "booking.notes", "booking", id);
  return { ok: true, message: "Notes saved." };
}

/* ------------------------------------------------------------------ Settings */

export async function saveSettingAction(key: SettingKey, value: unknown): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx) return FORBIDDEN;
  if (!(key in SETTINGS_SCHEMAS)) return { ok: false, message: "Unknown setting." };

  const parsed = SETTINGS_SCHEMAS[key].safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue ? `${issue.path.join(" › ") || "Value"}: ${issue.message}` : "Invalid value." };
  }

  const { error } = await ctx.supabase
    .from("business_settings")
    .upsert({ setting_key: key, setting_value: parsed.data, updated_by: ctx.admin.id }, { onConflict: "setting_key" });
  if (error) return { ok: false, message: "Could not save settings." };

  await audit(ctx.supabase, ctx.admin.id, "settings.update", "business_settings", key, { value: parsed.data });
  updateTag(TAGS.settings);
  return { ok: true, message: "Settings saved." };
}

export async function uploadLogoAction(formData: FormData): Promise<NonNullable<ActionState> & { url?: string }> {
  const ctx = await adminContext();
  if (!ctx) return FORBIDDEN;
  const file = formData.get("logo");
  if (file instanceof File && file.type === "image/svg+xml") {
    if (file.size > MAX_IMAGE_BYTES) return { ok: false, message: "Logo must be 5 MB or smaller." };
    const path = `brand/${crypto.randomUUID()}.svg`;
    const { error } = await ctx.supabase.storage.from("media").upload(path, file, { contentType: file.type });
    if (error) return { ok: false, message: "Logo upload failed." };
    return { ok: true, message: "Logo uploaded — remember to save.", url: ctx.supabase.storage.from("media").getPublicUrl(path).data.publicUrl };
  }
  const result = await uploadImage(ctx.supabase, file, "brand");
  if (result.error || !result.url) return { ok: false, message: result.error ?? "Choose a logo file to upload." };
  return { ok: true, message: "Logo uploaded — remember to save.", url: result.url };
}
