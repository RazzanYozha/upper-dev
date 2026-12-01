import { fail, notConfigured, ok, validationFail } from "@/lib/api";
import { mapDbError } from "@/lib/booking";
import { getAdminOrNull, getSessionUser } from "@/lib/data/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { adminBookingUpdateSchema, uuid } from "@/lib/validation/booking";

/** GET /api/bookings/:id — owner or admin only (enforced by RLS). */
export async function GET(_request: Request, ctx: RouteContext<"/api/bookings/[id]">) {
  if (!isSupabaseConfigured) return notConfigured();
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return fail(404, "NOT_FOUND", "Not found.");

  const user = await getSessionUser();
  if (!user) return fail(401, "AUTH_REQUIRED", "Please sign in first.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("*, barber:barbers(id, name), booking_items(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) return fail(500, "SERVER_ERROR", "Could not load booking.");
  if (!data) return fail(404, "NOT_FOUND", "Not found.");
  return ok(data);
}

/** PATCH /api/bookings/:id — admin status/payment changes via admin_update_booking(). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/bookings/[id]">) {
  if (!isSupabaseConfigured) return notConfigured();
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return fail(404, "NOT_FOUND", "Not found.");

  const admin = await getAdminOrNull();
  if (!admin) return fail(403, "FORBIDDEN", "You do not have permission to do that.");

  const parsed = adminBookingUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationFail(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_update_booking", {
    p_booking_id: id,
    p_status: parsed.data.status ?? null,
    p_payment_status: parsed.data.payment_status ?? null,
  });

  if (error) {
    const mapped = mapDbError(error);
    return fail(mapped.status, mapped.code, mapped.message);
  }
  return ok(data);
}
