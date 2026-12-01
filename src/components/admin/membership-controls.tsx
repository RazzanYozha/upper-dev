"use client";

import { useActionState, useState, useTransition } from "react";
import { adjustPointsAction, setMembershipStatusAction, updateRedemptionAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ActionMessage, SubmitRow, fieldError } from "./form-bits";

/** Points adjustment — written to the ledger and audit log by admin_adjust_points(). */
export function AdjustPointsForm({ membershipId }: { membershipId: string }) {
  const [state, action, pending] = useActionState(adjustPointsAction, null);
  return (
    <form action={action} className="space-y-4">
      <ActionMessage state={state} />
      <input type="hidden" name="membership_id" value={membershipId} />
      <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
        <Input label="Points (+/−)" name="points" type="number" step={1} required hint="Negative to deduct" error={fieldError(state, "points")} />
        <Input label="Reason (recorded in audit log)" name="reason" required maxLength={300} error={fieldError(state, "reason")} />
      </div>
      <SubmitRow pending={pending} label="Apply adjustment" />
    </form>
  );
}

export function MembershipStatusButton({ id, status }: { id: string; status: "active" | "suspended" }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const next = status === "active" ? "suspended" : "active";
  return (
    <div className="space-y-1">
      <Button
        size="sm"
        variant={status === "active" ? "danger" : "outline"}
        loading={pending}
        onClick={() => {
          if (next === "suspended" && !window.confirm("Suspend this membership? The member will not earn or redeem points.")) return;
          start(async () => setMsg((await setMembershipStatusAction(id, next))?.message ?? null));
        }}
      >
        {status === "active" ? "Suspend membership" : "Reactivate membership"}
      </Button>
      {msg && <p className="text-xs text-muted">{msg}</p>}
    </div>
  );
}

export function RedemptionActions({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={pending} onClick={() => start(async () => setMsg((await updateRedemptionAction(id, "fulfilled"))?.message ?? null))}>
        Fulfil
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Cancel this redemption and return the points?")) return;
          start(async () => setMsg((await updateRedemptionAction(id, "cancelled"))?.message ?? null));
        }}
      >
        Cancel
      </Button>
      {msg && <span className="text-xs text-muted">{msg}</span>}
    </div>
  );
}
