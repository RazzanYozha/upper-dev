"use server";

import { z } from "zod";
import { getSessionUser } from "@/lib/data/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { profileSchema } from "@/lib/validation/auth";

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Please check the form.", fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  // Only name and phone are writable; role/email are protected by a DB trigger.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id);

  if (error) return { ok: false, message: "We couldn’t save your profile. Please try again." };
  return { ok: true, message: "Profile updated." };
}
