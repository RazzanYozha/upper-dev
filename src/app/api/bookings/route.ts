import { fail, notConfigured, ok, validationFail } from "@/lib/api";
import { buildWhatsAppMessage, buildWhatsAppUrl, mapDbError, type CreatedBooking } from "@/lib/booking";
import { getSettings } from "@/lib/data/catalog";
import { getSessionUser } from "@/lib/data/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createBookingSchema } from "@/lib/validation/booking";

/**
 * POST /api/bookings — create a booking request (status PENDING).
 * Price, availability and guest policy are validated in the database function;
 * nothing price-related is accepted from the client.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured) return notConfigured();

  const body = await request.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);
  const input = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_booking", {
    p_service_ids: input.serviceIds,
    p_barber_id: input.barberId,
    p_date: input.date,
    p_start_time: input.startTime,
    p_customer_name: input.name,
    p_customer_phone: input.phone,
    p_customer_email: input.email || null,
    p_notes: input.notes || null,
    p_hairstyle_id: input.hairstyleId ?? null,
  });

  if (error) {
    const mapped = mapDbError(error);
    if (mapped.code === "SERVER_ERROR") console.error("[api/bookings] create failed", error.message);
    return fail(mapped.status, mapped.code, mapped.message);
  }

  const booking = data as CreatedBooking;
  const settings = await getSettings();
  const message = buildWhatsAppMessage(booking, { name: input.name, phone: input.phone, notes: input.notes });
  const whatsappUrl = buildWhatsAppUrl(settings.business_profile.whatsapp, message);

  return ok({ booking, whatsappUrl, message }, { status: 201 });
}

/** GET /api/bookings — the signed-in customer's bookings (RLS-scoped). */
export async function GET() {
  if (!isSupabaseConfigured) return notConfigured();
  const user = await getSessionUser();
  if (!user) return fail(401, "AUTH_REQUIRED", "Please sign in first.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("*, barber:barbers(id, name), booking_items(*)")
    .eq("user_id", user.id)
    .order("appointment_date", { ascending: false })
    .order("start_time", { ascending: false })
    .limit(100);

  if (error) return fail(500, "SERVER_ERROR", "Could not load bookings.");
  return ok(data);
}
