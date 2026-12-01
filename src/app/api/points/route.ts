import { fail, notConfigured, ok } from "@/lib/api";
import { getMyMembership, getMyPointTransactions } from "@/lib/data/account";
import { getSessionUser } from "@/lib/data/auth";
import { isSupabaseConfigured } from "@/lib/env";

/** GET /api/points — balance and recent ledger entries for the signed-in customer. */
export async function GET() {
  if (!isSupabaseConfigured) return notConfigured();
  const user = await getSessionUser();
  if (!user) return fail(401, "AUTH_REQUIRED", "Please sign in first.");
  const [membership, transactions] = await Promise.all([getMyMembership(), getMyPointTransactions(100)]);
  return ok({ balance: membership?.points_balance ?? 0, transactions });
}
