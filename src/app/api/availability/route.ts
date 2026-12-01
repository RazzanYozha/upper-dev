import type { NextRequest } from "next/server";
import { fail, notConfigured, ok, validationFail } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import type { AvailableSlot } from "@/lib/types";
import { availabilityQuerySchema } from "@/lib/validation/booking";

/**
 * GET /api/availability?date=YYYY-MM-DD&services=<uuid,uuid>&barber=<uuid|any>
 * Slots are computed in the database from opening hours, barber schedules,
 * active bookings and service durations (see get_available_slots).
 */
export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured) return notConfigured();

  const parsed = availabilityQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return validationFail(parsed.error);
  const { date, services, barber } = parsed.data;

  const { data, error } = await createPublicClient().rpc("get_available_slots", {
    p_date: date,
    p_service_ids: services,
    p_barber_id: barber === "any" ? null : barber,
  });

  if (error) {
    console.error("[api/availability]", error.message);
    return fail(500, "SERVER_ERROR", "Could not load availability.");
  }

  const slots = (data ?? []) as AvailableSlot[];
  return ok({ date, slots });
}
