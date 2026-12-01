"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { saveServiceAction, toggleServiceAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/field";
import { Badge } from "@/components/ui/primitives";
import { CATEGORY_META } from "@/config/site";
import type { Service } from "@/lib/types";
import { SERVICE_CATEGORIES } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";
import { ActionMessage, ActiveToggle, SubmitRow, fieldError } from "./form-bits";

export function ServiceManager({ services }: { services: Service[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <div className="space-y-8">
      {editing === "new" ? (
        <ServiceForm onDone={() => setEditing(null)} />
      ) : (
        <Button onClick={() => setEditing("new")}><Plus className="size-4" /> Add service</Button>
      )}

      {SERVICE_CATEGORIES.map((category) => {
        const list = services.filter((s) => s.category === category);
        return (
          <section key={category}>
            <h2 className="mb-3 font-serif text-2xl text-charcoal">{CATEGORY_META[category].label}</h2>
            {list.length === 0 ? (
              <p className="text-sm text-muted">No services.</p>
            ) : (
              <ul className="divide-y divide-beige rounded-[var(--radius-md)] border border-beige bg-surface">
                {list.map((s) =>
                  editing === s.id ? (
                    <li key={s.id} className="p-4"><ServiceForm service={s} onDone={() => setEditing(null)} /></li>
                  ) : (
                    <li key={s.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-charcoal">
                          {s.name}
                          {s.target_customer !== "all" && <span className="text-muted"> · {s.target_customer === "adult" ? "Adult" : "Kids"}</span>}
                        </p>
                        <p className="text-xs text-muted">
                          {s.duration_minutes ? `${s.duration_minutes} min` : "Duration not set"} · Sort {s.sort_order}
                        </p>
                      </div>
                      {!s.is_description_confirmed && <Badge tone="warning">Description unconfirmed</Badge>}
                      <span className="w-28 text-right font-semibold tabular-nums text-green">{formatRupiah(s.price)}</span>
                      <ActiveToggle active={s.is_active} label={s.name} onToggle={(next) => toggleServiceAction(s.id, next)} />
                      <Button size="sm" variant="ghost" onClick={() => setEditing(s.id)} aria-label={`Edit ${s.name}`}>
                        <Pencil className="size-3.5" /> Edit
                      </Button>
                    </li>
                  ),
                )}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ServiceForm({ service, onDone }: { service?: Service; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveServiceAction, null);

  return (
    <form action={action} className="space-y-4 rounded-[var(--radius-md)] border border-green/30 bg-ivory p-5" encType="multipart/form-data">
      <p className="font-serif text-2xl text-charcoal">{service ? `Edit ${service.name}` : "New service"}</p>
      <ActionMessage state={state} />
      <input type="hidden" name="id" value={service?.id ?? ""} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Name" name="name" defaultValue={service?.name} required error={fieldError(state, "name")} />
        <Input label="Price (Rupiah)" name="price" type="number" min={0} step={1000} defaultValue={service?.price} required error={fieldError(state, "price")} />
        <Select label="Category" name="category" defaultValue={service?.category ?? "haircut"} error={fieldError(state, "category")}>
          {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].label}</option>)}
        </Select>
        <Select label="Target customer" name="target_customer" defaultValue={service?.target_customer ?? "all"} error={fieldError(state, "target_customer")}>
          <option value="all">All</option>
          <option value="adult">Adult</option>
          <option value="kids">Kids</option>
        </Select>
        <Input
          label="Duration (minutes)"
          name="duration_minutes"
          type="number"
          min={5}
          max={600}
          defaultValue={service?.duration_minutes ?? ""}
          hint="Leave empty if not confirmed — booking then uses the slot interval."
          error={fieldError(state, "duration_minutes")}
        />
        <Input label="Sort order" name="sort_order" type="number" min={0} defaultValue={service?.sort_order ?? 0} error={fieldError(state, "sort_order")} />
        <Textarea label="Description" name="description" defaultValue={service?.description ?? ""} wrapperClassName="md:col-span-2" error={fieldError(state, "description")} />
        <Input label="Image" name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" hint="JPEG, PNG, WebP or AVIF · max 5 MB" className="pt-2.5" />
        <div className="flex flex-col justify-center gap-3">
          <Checkbox name="is_active" label="Active (visible and bookable)" defaultChecked={service?.is_active ?? true} />
          <Checkbox name="is_description_confirmed" label="Description confirmed by the business" defaultChecked={service?.is_description_confirmed ?? false} />
          {service?.image_url && <Checkbox name="remove_image" label="Remove current image" />}
        </div>
      </div>
      <SubmitRow pending={pending} onCancel={onDone} label={service ? "Save changes" : "Create service"} />
    </form>
  );
}
