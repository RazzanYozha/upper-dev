import "server-only";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, { ...init, headers: { "Cache-Control": "no-store", ...init?.headers } });
}

export function fail(status: number, code: string, message: string) {
  return NextResponse.json({ ok: false, error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export function validationFail(error: ZodError) {
  const first = error.issues[0];
  return fail(422, "VALIDATION_ERROR", first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input");
}

export const notConfigured = () =>
  fail(503, "NOT_CONFIGURED", "The booking backend is not configured yet. Please contact the barbershop directly.");
