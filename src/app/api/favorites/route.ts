import { z } from "zod";
import { fail, notConfigured, ok, validationFail } from "@/lib/api";
import { getSessionUser } from "@/lib/data/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { uuid } from "@/lib/validation/booking";

const schema = z.object({ hairstyle_id: uuid });

async function handle(request: Request, method: "add" | "remove") {
  if (!isSupabaseConfigured) return notConfigured();
  const user = await getSessionUser();
  if (!user) return fail(401, "AUTH_REQUIRED", "Please sign in to save favourites.");

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationFail(parsed.error);

  const supabase = await createClient();
  const { error } =
    method === "add"
      ? await supabase
          .from("favorite_hairstyles")
          .upsert({ user_id: user.id, hairstyle_id: parsed.data.hairstyle_id }, { onConflict: "user_id,hairstyle_id", ignoreDuplicates: true })
      : await supabase.from("favorite_hairstyles").delete().eq("user_id", user.id).eq("hairstyle_id", parsed.data.hairstyle_id);

  if (error) return fail(500, "SERVER_ERROR", "Could not update favourites.");
  return ok({ saved: method === "add" });
}

/** POST /api/favorites — save a hairstyle reference. DELETE — remove it. */
export const POST = (request: Request) => handle(request, "add");
export const DELETE = (request: Request) => handle(request, "remove");
