"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { Pencil, Plus, UsersRound } from "lucide-react";
import { saveBarberAction, toggleBarberAction } from "@/app/admin/actions";
import { workingDays } from "@/components/booking/barber-selector";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/primitives";
import type { BarberWithSchedule } from "@/lib/data/catalog";
import { DAY_NAMES, DAY_ORDER } from "@/lib/settings";
import { cn, initials } from "@/lib/utils";
import { ActionMessage, ActiveToggle, SubmitRow, fieldError } from "./form-bits";

export function BarberManager({ barbers }: { barbers: BarberWithSchedule[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <div className="space-y-6">
      {editing === "new" ? (
        <BarberForm onDone={() => setEditing(null)} />
      ) : (
        <Button onClick={() => setEditing("new")}><Plus className="size-4" /> Add barber</Button>
      )}

      {barbers.length === 0 && editing !== "new" && (
        <EmptyState icon={UsersRound} title="No barbers yet" description="Add your team to enable online booking. Only real staff profiles should be added." />
      )}

      <ul className="space-y-3">
        {barbers.map((b) =>
          editing === b.id ? (
            <li key={b.id}><BarberForm barber={b} onDone={() => setEditing(null)} /></li>
          ) : (
            <li key={b.id} className="flex flex-wrap items-center gap-4 rounded-[var(--radius-md)] border border-beige bg-surface p-4">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-beige">
                {b.photo_url ? (
                  <Image src={b.photo_url} alt="" fill sizes="56px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center font-serif text-xl text-green">{initials(b.name)}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-xl text-charcoal">{b.name}</p>
                <p className="text-xs text-muted">{b.specialization ?? "No specialization"} · {workingDays(b)}</p>
              </div>
              <ActiveToggle active={b.is_active} label={b.name} onToggle={(next) => toggleBarberAction(b.id, next)} />
              <Button size="sm" variant="ghost" onClick={() => setEditing(b.id)}><Pencil className="size-3.5" /> Edit</Button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

interface DaySchedule {
  day_of_week: number;
  is_available: boolean;
  start_time: string;
  end_time: string;
}

function initialSchedule(barber?: BarberWithSchedule): DaySchedule[] {
  return [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const existing = barber?.schedules.find((s) => s.day_of_week === d);
    return existing
      ? { day_of_week: d, is_available: existing.is_available, start_time: existing.start_time.slice(0, 5), end_time: existing.end_time.slice(0, 5) }
      : { day_of_week: d, is_available: false, start_time: "", end_time: "" };
  });
}

function BarberForm({ barber, onDone }: { barber?: BarberWithSchedule; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveBarberAction, null);
  const [schedule, setSchedule] = useState<DaySchedule[]>(() => initialSchedule(barber));
  const setDay = (d: number, patch: Partial<DaySchedule>) => setSchedule((s) => s.map((x) => (x.day_of_week === d ? { ...x, ...patch } : x)));
  const timeInput = "h-10 rounded-[var(--radius-sm)] border border-beige-deep bg-surface px-2 text-sm disabled:opacity-40";

  return (
    <form action={action} className="space-y-4 rounded-[var(--radius-md)] border border-green/30 bg-ivory p-5">
      <p className="font-serif text-2xl text-charcoal">{barber ? `Edit ${barber.name}` : "New barber"}</p>
      <ActionMessage state={state} />
      <input type="hidden" name="id" value={barber?.id ?? ""} />
      <input type="hidden" name="schedule" value={JSON.stringify(schedule)} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Name" name="name" defaultValue={barber?.name} required error={fieldError(state, "name")} />
        <Input label="Specialization" name="specialization" defaultValue={barber?.specialization ?? ""} error={fieldError(state, "specialization")} />
        <Textarea label="Short biography" name="bio" defaultValue={barber?.bio ?? ""} wrapperClassName="md:col-span-2" error={fieldError(state, "bio")} />
        <Input label="Photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" hint="JPEG, PNG, WebP or AVIF · max 5 MB" className="pt-2.5" />
        <div className="flex flex-col justify-center gap-3">
          <Input label="Sort order" name="sort_order" type="number" min={0} defaultValue={barber?.sort_order ?? 0} />
          <Checkbox name="is_active" label="Active (shown and bookable)" defaultChecked={barber?.is_active ?? true} />
          {barber?.photo_url && <Checkbox name="remove_photo" label="Remove current photo" />}
        </div>
      </div>

      <fieldset className="rounded-[var(--radius-sm)] border border-beige-deep p-4">
        <legend className="px-1 text-sm font-semibold text-charcoal">Working schedule</legend>
        <p className="mb-3 text-xs text-muted">Bookable slots are the overlap of these hours and the business opening hours.</p>
        <div className="space-y-2">
          {DAY_ORDER.map((d) => {
            const day = schedule.find((s) => s.day_of_week === d)!;
            return (
              <div key={d} className={cn("flex flex-wrap items-center gap-3", !day.is_available && "text-muted")}>
                <label className="flex w-36 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-green"
                    checked={day.is_available}
                    onChange={(e) => setDay(d, { is_available: e.target.checked })}
                  />
                  {DAY_NAMES[d]}
                </label>
                <input type="time" aria-label={`${DAY_NAMES[d]} start`} className={timeInput} disabled={!day.is_available} value={day.start_time} onChange={(e) => setDay(d, { start_time: e.target.value })} required={day.is_available} />
                <span>–</span>
                <input type="time" aria-label={`${DAY_NAMES[d]} end`} className={timeInput} disabled={!day.is_available} value={day.end_time} onChange={(e) => setDay(d, { end_time: e.target.value })} required={day.is_available} />
              </div>
            );
          })}
        </div>
      </fieldset>
      <SubmitRow pending={pending} onCancel={onDone} label={barber ? "Save changes" : "Add barber"} />
    </form>
  );
}
