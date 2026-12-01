import { z } from "zod";
import { fail, notConfigured, ok, validationFail } from "@/lib/api";
import { mapDbError } from "@/lib/booking";
import { getSessionUser } from "@/lib/data/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { uuid } from "@/lib/validation/booking";

const schema = z.object({ reward_id: uuid });

/**
 * POST /api/rewards/redeem — balance, rule and reward checks all happen inside the
 * redeem_reward() database function under a row lock. Points are never taken
 * from the request.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured) return notConfigured();
  const user = await getSessionUser();
  if (!user) return fail(401, "AUTH_REQUIRED", "Please sign in first.");

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationFail(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("redeem_reward", { p_reward_id: parsed.data.reward_id });
  if (error) {
    const mapped = mapDbError(error);
    return fail(mapped.status, mapped.code, mapped.message);
  }
  return ok(data);
}
