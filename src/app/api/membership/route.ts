import { fail, notConfigured, ok } from "@/lib/api";
import { getMyMembership } from "@/lib/data/account";
import { getSessionUser } from "@/lib/data/auth";
import { isSupabaseConfigured } from "@/lib/env";

/** GET /api/membership — the signed-in customer's membership. */
export async function GET() {
  if (!isSupabaseConfigured) return notConfigured();
  const user = await getSessionUser();
  if (!user) return fail(401, "AUTH_REQUIRED", "Please sign in first.");
  const membership = await getMyMembership();
  if (!membership) return fail(404, "NO_MEMBERSHIP", "No membership found for this account.");
  return ok(membership);
}
