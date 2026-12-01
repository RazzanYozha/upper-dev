import { ok } from "@/lib/api";
import { getBarbers } from "@/lib/data/catalog";

/** GET /api/barbers — active barbers with working schedules (public, cached). */
export async function GET() {
  const barbers = await getBarbers();
  return ok(barbers);
}
