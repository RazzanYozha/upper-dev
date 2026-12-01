import { ok } from "@/lib/api";
import { getServices } from "@/lib/data/catalog";

/** GET /api/services — active service catalogue (public, cached). */
export async function GET() {
  const services = await getServices();
  return ok(services);
}
