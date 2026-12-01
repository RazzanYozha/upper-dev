"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import type { ActionState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ActionMessage({ state }: { state: ActionState }) {
  if (!state?.message) return null;
  return <Notice tone={state.ok ? "green" : "danger"}>{state.message}</Notice>;
}

export const fieldError = (state: ActionState, key: string) => state?.fieldErrors?.[key]?.[0];

/** Active/inactive toggle that calls a server action. */
export function ActiveToggle({ active, onToggle, label }: { active: boolean; onToggle: (next: boolean) => Promise<ActionState>; label: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={`${label}: ${active ? "active" : "inactive"}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await onToggle(!active);
            setError(res?.ok ? null : res?.message ?? "Failed");
          })
        }
        className={cn("relative h-6 w-11 rounded-full transition-colors disabled:opacity-50", active ? "bg-green" : "bg-beige-deep")}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-ivory shadow ring-1 ring-charcoal/40 transition-transform", active ? "translate-x-5" : "translate-x-0.5")} />
      </button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </span>
  );
}

export function SubmitRow({ pending, onCancel, label = "Save" }: { pending: boolean; onCancel?: () => void; label?: string }) {
  return (
    <div className="flex gap-2 pt-2">
      <Button type="submit" loading={pending}>{label}</Button>
      {onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}
    </div>
  );
}
