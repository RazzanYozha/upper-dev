import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/**
 * Data Access Layer for identity. Every protected page, Server Action and Route
 * Handler goes through these helpers — the proxy redirect is only a convenience.
 * These read cookies: render callers behind <Suspense>.
 */

export interface SessionUser {
  id: string;
  email: string;
  profile: Profile | null;
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { id: user.id, email: user.email ?? "", profile: (profile as Profile | null) ?? null };
});

export async function requireUser(next = "/account"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin");
  if (user.profile?.role !== "admin") notFound();
  return user;
}

/** For Server Actions / Route Handlers: returns null instead of redirecting. */
export async function getAdminOrNull(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  return user?.profile?.role === "admin" ? user : null;
}
