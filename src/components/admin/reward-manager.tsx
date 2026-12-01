"use client";

import { useActionState, useState } from "react";
import { Gift, Pencil, Plus } from "lucide-react";
import { saveRewardAction, toggleRewardAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/primitives";
import type { Reward } from "@/lib/types";
import { ActionMessage, ActiveToggle, SubmitRow, fieldError } from "./form-bits";

export function RewardManager({ rewards }: { rewards: Reward[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="space-y-6">
      {editing === "new" ? <RewardForm onDone={() => setEditing(null)} /> : <Button onClick={() => setEditing("new")}><Plus className="size-4" /> Add reward</Button>}
      {rewards.length === 0 && editing !== "new" && (
        <EmptyState icon={Gift} title="No rewards configured" description="Create rewards once the redemption rules are agreed. Inactive rewards are hidden from members." />
      )}
      <ul className="space-y-3">
        {rewards.map((r) =>
          editing === r.id ? (
            <li key={r.id}><RewardForm reward={r} onDone={() => setEditing(null)} /></li>
          ) : (
            <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-[var(--radius-md)] border border-beige bg-surface p-4">
              <div className="min-w-0 flex-1">
                <p className="font-serif text-xl text-charcoal">{r.name}</p>
                {r.description && <p className="text-sm text-muted">{r.description}</p>}
              </div>
              <span className="font-semibold tabular-nums text-green">{r.required_points.toLocaleString("id-ID")} pts</span>
              <ActiveToggle active={r.is_active} label={r.name} onToggle={(next) => toggleRewardAction(r.id, next)} />
              <Button size="sm" variant="ghost" onClick={() => setEditing(r.id)}><Pencil className="size-3.5" /> Edit</Button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

function RewardForm({ reward, onDone }: { reward?: Reward; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveRewardAction, null);
  return (
    <form action={action} className="space-y-4 rounded-[var(--radius-md)] border border-green/30 bg-ivory p-5">
      <p className="font-serif text-2xl text-charcoal">{reward ? `Edit ${reward.name}` : "New reward"}</p>
      <ActionMessage state={state} />
      <input type="hidden" name="id" value={reward?.id ?? ""} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Name" name="name" defaultValue={reward?.name} required error={fieldError(state, "name")} />
        <Input label="Required points" name="required_points" type="number" min={1} defaultValue={reward?.required_points} required error={fieldError(state, "required_points")} />
        <Textarea label="Description" name="description" defaultValue={reward?.description ?? ""} wrapperClassName="md:col-span-2" error={fieldError(state, "description")} />
        <Checkbox name="is_active" label="Active (visible to members)" defaultChecked={reward?.is_active ?? true} />
      </div>
      <SubmitRow pending={pending} onCancel={onDone} label={reward ? "Save changes" : "Create reward"} />
    </form>
  );
}
