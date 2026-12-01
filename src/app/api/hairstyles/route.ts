import { ok } from "@/lib/api";
import { getHairstyles } from "@/lib/data/catalog";

/** GET /api/hairstyles — AI Studio reference hairstyles (public, cached). */
export async function GET() {
  const hairstyles = await getHairstyles();
  return ok(hairstyles);
}
