"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { saveSettingAction, uploadLogoAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import type { ActionState } from "@/lib/types";
import { DAY_NAMES, DAY_ORDER, type BusinessSettings, type SettingKey } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { ActionMessage } from "./form-bits";

function useSave(key: SettingKey) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  const save = (value: unknown) => start(async () => setState(await saveSettingAction(key, value)));
  return { pending, state, save };
}

function Panel({ id, title, description, children }: { id: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-[var(--radius-md)] border border-beige bg-surface p-6 sm:p-8">
      <h2 className="font-serif text-3xl text-charcoal">{title}</h2>
      {description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

const formValues = (e: FormEvent<HTMLFormElement>) => Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;

export function BusinessProfileForm({ value }: { value: BusinessSettings["business_profile"] }) {
  const { pending, state, save } = useSave("business_profile");
  const [logoUrl, setLogoUrl] = useState(value.logo_url);
  const [logoMsg, setLogoMsg] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();

  return (
    <Panel id="profile" title="Business profile" description="Shown in the footer, location section and WhatsApp booking flow. Leave unknown fields empty — the site shows a clear placeholder.">
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...formValues(e), logo_url: logoUrl });
        }}
      >
        <div className="md:col-span-2"><ActionMessage state={state} /></div>
        <Input label="Barbershop name" name="name" defaultValue={value.name} required />
        <Input label="Tagline" name="tagline" defaultValue={value.tagline} />
        <Input label="WhatsApp number" name="whatsapp" defaultValue={value.whatsapp} placeholder="0812 3456 7890" hint="Receives booking confirmation messages." />
        <Input label="Phone" name="phone" defaultValue={value.phone} />
        <Input label="Email" name="email" type="email" defaultValue={value.email} />
        <Input label="Instagram URL" name="instagram_url" type="url" defaultValue={value.instagram_url} placeholder="https://instagram.com/…" />
        <Textarea label="Address" name="address" defaultValue={value.address} wrapperClassName="md:col-span-2" />
        <Input label="Google Maps link" name="maps_url" type="url" defaultValue={value.maps_url} wrapperClassName="md:col-span-2" placeholder="https://maps.google.com/…" />
        <div className="space-y-2 md:col-span-2">
          <Input label="Logo URL" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} hint="Upload the official logo file below, or paste a URL / path such as /brand/upper-u-logo.svg." />
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept="image/svg+xml,image/png,image/webp"
              aria-label="Upload logo"
              className="text-sm"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const fd = new FormData();
                fd.set("logo", file);
                startUpload(async () => {
                  const res = await uploadLogoAction(fd);
                  setLogoMsg(res?.message ?? null);
                  if (res?.ok && res.url) setLogoUrl(res.url);
                });
              }}
            />
            {uploading && <span className="text-xs text-muted">Uploading…</span>}
            {logoMsg && <span className="text-xs text-muted">{logoMsg}</span>}
          </div>
        </div>
        <div className="md:col-span-2"><Button type="submit" loading={pending}>Save business profile</Button></div>
      </form>
    </Panel>
  );
}

export function OpeningHoursForm({ value }: { value: BusinessSettings["opening_hours"] }) {
  const { pending, state, save } = useSave("opening_hours");
  const [days, setDays] = useState(() =>
    Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => {
      const v = value.days[String(d) as keyof typeof value.days];
      return [d, { open: Boolean(v), from: v?.open ?? "", to: v?.close ?? "" }];
    })) as Record<number, { open: boolean; from: string; to: string }>,
  );
  const timeInput = "h-10 rounded-[var(--radius-sm)] border border-beige-deep bg-surface px-2 text-sm disabled:opacity-40";

  return (
    <Panel id="hours" title="Opening hours" description="Times are in WIB (Asia/Jakarta). Days left closed have no bookable slots.">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          save({ days: Object.fromEntries(Object.entries(days).map(([d, v]) => [d, v.open ? { open: v.from, close: v.to } : null])) });
        }}
      >
        <ActionMessage state={state} />
        {DAY_ORDER.map((d) => (
          <div key={d} className={cn("flex flex-wrap items-center gap-3", !days[d].open && "text-muted")}>
            <label className="flex w-36 items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-green" checked={days[d].open} onChange={(e) => setDays((s) => ({ ...s, [d]: { ...s[d], open: e.target.checked } }))} />
              {DAY_NAMES[d]}
            </label>
            <input type="time" aria-label={`${DAY_NAMES[d]} opens`} className={timeInput} disabled={!days[d].open} required={days[d].open} value={days[d].from} onChange={(e) => setDays((s) => ({ ...s, [d]: { ...s[d], from: e.target.value } }))} />
            <span>–</span>
            <input type="time" aria-label={`${DAY_NAMES[d]} closes`} className={timeInput} disabled={!days[d].open} required={days[d].open} value={days[d].to} onChange={(e) => setDays((s) => ({ ...s, [d]: { ...s[d], to: e.target.value } }))} />
            {!days[d].open && <span className="text-xs">Closed</span>}
          </div>
        ))}
        <Button type="submit" loading={pending} className="mt-2">Save opening hours</Button>
      </form>
    </Panel>
  );
}

export function BookingRulesForm({ value }: { value: BusinessSettings["booking_rules"] }) {
  const { pending, state, save } = useSave("booking_rules");
  return (
    <Panel id="booking" title="Booking rules" description="Controls how appointment slots are generated and who can book.">
      <form
        className="grid gap-4 md:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          const v = formValues(e);
          save({ ...v, allow_guest_booking: v.allow_guest_booking === "on" });
        }}
      >
        <div className="md:col-span-3"><ActionMessage state={state} /></div>
        <Input label="Slot interval (minutes)" name="slot_interval_minutes" type="number" min={5} max={240} defaultValue={value.slot_interval_minutes} hint="Also used as the duration of services without a configured duration." />
        <Input label="Minimum notice (minutes)" name="min_notice_minutes" type="number" min={0} defaultValue={value.min_notice_minutes} />
        <Input label="Book up to (days ahead)" name="max_advance_days" type="number" min={1} max={365} defaultValue={value.max_advance_days} />
        <div className="md:col-span-3"><Checkbox name="allow_guest_booking" label="Allow guest booking (without an account)" defaultChecked={value.allow_guest_booking} /></div>
        <Textarea label="Booking policy" name="policy_text" defaultValue={value.policy_text} wrapperClassName="md:col-span-3" hint="Shown to customers before they submit. Leave empty if no policy has been agreed." />
        <div className="md:col-span-3"><Button type="submit" loading={pending}>Save booking rules</Button></div>
      </form>
    </Panel>
  );
}

export function LoyaltyRulesForm({ value }: { value: BusinessSettings["loyalty_rules"] }) {
  const { pending, state, save } = useSave("loyalty_rules");
  return (
    <Panel
      id="loyalty"
      title="Loyalty rules"
      description="Points are awarded once per booking, only when it is marked completed and paid. Nothing is awarded until earning is enabled and a rate is set."
    >
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = formValues(e);
          save({
            earning_enabled: v.earning_enabled === "on",
            redemption_enabled: v.redemption_enabled === "on",
            rupiah_per_point: v.rupiah_per_point ? Number(v.rupiah_per_point) : null,
            rules_text: v.rules_text,
          });
        }}
      >
        <div className="md:col-span-2"><ActionMessage state={state} /></div>
        <Input label="Spend per 1 point (Rupiah)" name="rupiah_per_point" type="number" min={1} defaultValue={value.rupiah_per_point ?? ""} hint="Example: 10000 means Rp10.000 = 1 point. Empty = not configured." />
        <div className="flex flex-col justify-center gap-3">
          <Checkbox name="earning_enabled" label="Enable point earning" defaultChecked={value.earning_enabled} />
          <Checkbox name="redemption_enabled" label="Enable reward redemption" defaultChecked={value.redemption_enabled} />
        </div>
        <Textarea label="Customer-facing rules" name="rules_text" defaultValue={value.rules_text} wrapperClassName="md:col-span-2" hint="Explain the programme in your own words. Shown on the Membership page and in member dashboards." />
        <div className="md:col-span-2"><Button type="submit" loading={pending}>Save loyalty rules</Button></div>
      </form>
    </Panel>
  );
}
