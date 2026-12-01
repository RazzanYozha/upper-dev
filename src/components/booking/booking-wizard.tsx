"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, MessageCircle, Sparkles, UsersRound } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { EmptyState, Notice, Skeleton } from "@/components/ui/primitives";
import type { BarberWithSchedule } from "@/lib/data/catalog";
import { groupServices } from "@/lib/services";
import type { OpeningHours } from "@/lib/settings";
import type { AvailableSlot, Service, ServiceCategory } from "@/lib/types";
import { cn, formatRupiah, todayInBusinessTz } from "@/lib/utils";
import { customerDetailsSchema, type CustomerDetails } from "@/lib/validation/booking";
import { AppointmentCalendar } from "./appointment-calendar";
import { BarberSelector } from "./barber-selector";
import { BookingStepper } from "./booking-stepper";
import { BookingSummary } from "./booking-summary";
import { ServiceSelector } from "./service-selector";
import { TimeSlotSelector } from "./time-slot-selector";

const STEPS = ["Service", "Barber", "Date & time", "Your details", "Summary"] as const;
const DRAFT_KEY = "upperu:booking-draft";
import { LAST_BOOKING_KEY } from "@/lib/booking";

interface Draft {
  step: number;
  serviceIds: string[];
  barberId: string | "any" | null;
  date: string | null;
  startTime: string | null;
  details: CustomerDetails;
  hairstyleId: string | null;
  look: string | null;
}

export interface BookingWizardProps {
  services: Service[];
  barbers: BarberWithSchedule[];
  openingHours: OpeningHours;
  maxAdvanceDays: number;
  allowGuest: boolean;
  policyText: string;
  backendReady: boolean;
  whatsappConfigured: boolean;
  user: { name: string; phone: string; email: string } | null;
  prefill: { serviceId?: string; category?: ServiceCategory; hairstyleId?: string; look?: string };
}

const subscribe = () => () => {};

/** Renders the wizard only after hydration so the persisted draft can be restored safely. */
export function BookingWizard(props: BookingWizardProps) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  if (!hydrated) return <WizardSkeleton />;
  return <Wizard {...props} />;
}

export function WizardSkeleton() {
  return (
    <div className="space-y-8" aria-busy aria-label="Loading booking">
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-12 w-2/3" />
      <div className="space-y-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    </div>
  );
}

function loadDraft(props: BookingWizardProps): Draft {
  const validIds = new Set(props.services.map((s) => s.id));
  const fromUrl = Boolean(props.prefill.serviceId || props.prefill.category || props.prefill.hairstyleId);
  const base: Draft = {
    step: 0,
    serviceIds: props.prefill.serviceId && validIds.has(props.prefill.serviceId) ? [props.prefill.serviceId] : [],
    barberId: null,
    date: null,
    startTime: null,
    details: { name: props.user?.name ?? "", phone: props.user?.phone ?? "", email: props.user?.email ?? "", notes: "" },
    hairstyleId: props.prefill.hairstyleId ?? null,
    look: props.prefill.look ?? null,
  };
  if (fromUrl) return base; // an explicit link (e.g. "Book this look") starts a fresh booking
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Draft>;
    return {
      ...base,
      ...saved,
      serviceIds: (saved.serviceIds ?? []).filter((id) => validIds.has(id)),
      details: { ...base.details, ...saved.details },
      step: Math.min(saved.step ?? 0, 3),
    };
  } catch {
    return base;
  }
}

function Wizard(props: BookingWizardProps) {
  const { services, barbers, openingHours, maxAdvanceDays, allowGuest, backendReady, user } = props;
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => loadDraft(props));
  const [category, setCategory] = useState<ServiceCategory>(() => {
    const preselected = services.find((s) => s.id === draft.serviceIds[0]);
    return preselected?.category ?? props.prefill.category ?? "haircut";
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const today = useMemo(() => todayInBusinessTz(), []);

  const groups = useMemo(() => groupServices(services), [services]);
  const selectedServices = services.filter((s) => draft.serviceIds.includes(s.id));
  const total = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const barberName =
    draft.barberId === "any" ? "Next available barber" : barbers.find((b) => b.id === draft.barberId)?.name ?? "—";

  // Persist the draft so navigating away and back keeps the context.
  useEffect(() => {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const goTo = (step: number) => {
    update({ step });
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* ---------- availability ---------- */
  const availabilityKey =
    draft.date && draft.serviceIds.length > 0 && draft.barberId
      ? `${draft.date}|${[...draft.serviceIds].sort().join(",")}|${draft.barberId}`
      : null;
  const [availability, setAvailability] = useState<{ key: string; slots: AvailableSlot[]; error: string | null } | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    if (!availabilityKey || !backendReady) return;
    const controller = new AbortController();
    const [date, ids, barber] = availabilityKey.split("|");
    fetch(`/api/availability?date=${date}&services=${ids}&barber=${barber}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json?.error?.message ?? "Could not load availability.");
        setAvailability({ key: availabilityKey, slots: json.data.slots, error: null });
      })
      .catch((err: Error) => {
        if (err.name !== "AbortError") setAvailability({ key: availabilityKey, slots: [], error: err.message });
      });
    return () => controller.abort();
  }, [availabilityKey, backendReady, refreshToken]);

  const slotsLoading = Boolean(availabilityKey && backendReady && availability?.key !== availabilityKey);
  const times = useMemo(() => {
    if (!availability || availability.key !== availabilityKey) return [];
    return [...new Set(availability.slots.map((s) => s.start_time.slice(0, 5)))].sort();
  }, [availability, availabilityKey]);

  const isDayOpen = (dow: number) => {
    const hours = openingHours.days[String(dow) as keyof OpeningHours["days"]];
    if (!hours) return false;
    const pool = draft.barberId && draft.barberId !== "any" ? barbers.filter((b) => b.id === draft.barberId) : barbers;
    return pool.some((b) => b.schedules.some((s) => s.day_of_week === dow && s.is_available));
  };

  /* ---------- details form ---------- */
  const form = useForm<z.input<typeof customerDetailsSchema>, unknown, CustomerDetails>({
    resolver: zodResolver(customerDetailsSchema),
    defaultValues: draft.details,
    mode: "onTouched",
  });

  /* ---------- submit ---------- */
  async function submit() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceIds: draft.serviceIds,
          barberId: draft.barberId === "any" ? null : draft.barberId,
          date: draft.date,
          startTime: draft.startTime,
          hairstyleId: draft.hairstyleId,
          ...draft.details,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const code = json?.error?.code;
        setSubmitError(json?.error?.message ?? "Something went wrong. Please try again.");
        if (code === "SLOT_UNAVAILABLE") {
          update({ startTime: null, step: 2 });
          setRefreshToken((t) => t + 1);
        }
        return;
      }
      window.sessionStorage.setItem(
        LAST_BOOKING_KEY,
        JSON.stringify({ ...json.data, customer: { name: draft.details.name, phone: draft.details.phone } }),
      );
      window.sessionStorage.removeItem(DRAFT_KEY);
      router.push("/booking/success");
    } catch {
      setSubmitError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const needsSignIn = !allowGuest && !user;

  return (
    <div id="booking" className="scroll-mt-28">
      {!backendReady && (
        <Notice tone="warning" title="Online booking is not connected yet" className="mb-8">
          The booking backend has not been configured, so appointments cannot be submitted online at the moment.
        </Notice>
      )}
      {draft.look && (
        <Notice tone="green" className="mb-8">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="size-4 text-green" /> Booking the look <strong className="font-semibold text-charcoal">{draft.look}</strong> from AI Studio.
          </span>
        </Notice>
      )}

      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <BookingStepper steps={STEPS} current={draft.step} onStep={goTo} />

          <AnimatePresence mode="wait">
            <motion.div
              key={draft.step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="mt-10"
            >
              {draft.step === 0 && (
                <StepShell title="Choose your services" description="Select one or more services. Haircuts are available for adults and kids.">
                  <ServiceSelector
                    groups={groups}
                    selectedIds={draft.serviceIds}
                    onChange={(serviceIds) => update({ serviceIds, startTime: null })}
                    activeCategory={category}
                    onCategory={setCategory}
                  />
                  <StepFooter canNext={draft.serviceIds.length > 0} onNext={() => goTo(1)} hint={draft.serviceIds.length === 0 ? "Select at least one service to continue." : undefined} />
                </StepShell>
              )}

              {draft.step === 1 && (
                <StepShell title="Choose your barber" description="Pick a barber or let us match you with the next available one.">
                  {barbers.length === 0 ? (
                    <EmptyState
                      icon={UsersRound}
                      title="No barbers available for online booking"
                      description="Barber schedules haven’t been published yet. Please contact the barbershop directly to book."
                    />
                  ) : (
                    <BarberSelector barbers={barbers} value={draft.barberId} onChange={(barberId) => update({ barberId, startTime: null })} />
                  )}
                  <StepFooter canNext={Boolean(draft.barberId) && barbers.length > 0} onBack={() => goTo(0)} onNext={() => goTo(2)} />
                </StepShell>
              )}

              {draft.step === 2 && (
                <StepShell title="Pick a date & time" description="Available times reflect opening hours, barber schedules and existing bookings.">
                  {submitError && <Notice tone="danger" className="mb-6">{submitError}</Notice>}
                  <div className="grid gap-8 md:grid-cols-2">
                    <AppointmentCalendar
                      today={today}
                      maxAdvanceDays={maxAdvanceDays}
                      value={draft.date}
                      onChange={(date) => update({ date, startTime: null })}
                      isDayOpen={isDayOpen}
                    />
                    <div>
                      {!draft.date ? (
                        <p className="rounded-[var(--radius-md)] border border-dashed border-beige-deep p-8 text-center text-sm text-muted">
                          Select a date to see available times.
                        </p>
                      ) : (
                        <TimeSlotSelector
                          times={times}
                          value={draft.startTime?.slice(0, 5) ?? null}
                          onChange={(t) => update({ startTime: t })}
                          loading={slotsLoading}
                          error={!backendReady ? "Online booking is not connected yet." : availability?.key === availabilityKey ? availability?.error ?? null : null}
                        />
                      )}
                    </div>
                  </div>
                  <StepFooter canNext={Boolean(draft.date && draft.startTime)} onBack={() => goTo(1)} onNext={() => goTo(3)} />
                </StepShell>
              )}

              {draft.step === 3 && (
                <StepShell title="Your details" description="We’ll use your WhatsApp number to confirm your appointment.">
                  {needsSignIn ? (
                    <Notice tone="neutral" title="Sign in required">
                      Please <Link href="/login?next=/booking" className="font-semibold text-green underline">sign in</Link> or{" "}
                      <Link href="/register" className="font-semibold text-green underline">create a free account</Link> to complete your booking.
                    </Notice>
                  ) : (
                    <form
                      id="details-form"
                      noValidate
                      onSubmit={form.handleSubmit((details) => {
                        update({ details, step: 4 });
                      })}
                      className="grid gap-5 sm:grid-cols-2"
                    >
                      <Input label="Full name" autoComplete="name" required {...form.register("name")} error={form.formState.errors.name?.message} />
                      <Input label="WhatsApp number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" required {...form.register("phone")} error={form.formState.errors.phone?.message} />
                      <Input label="Email" type="email" autoComplete="email" hint="Optional" wrapperClassName="sm:col-span-2" {...form.register("email")} error={form.formState.errors.email?.message} />
                      <Textarea label="Additional notes" hint="Optional — anything your barber should know." wrapperClassName="sm:col-span-2" {...form.register("notes")} error={form.formState.errors.notes?.message} />
                      {!user && (
                        <p className="text-sm text-muted sm:col-span-2">
                          Booking as a guest. <Link href="/login?next=/booking" className="font-semibold text-green underline-offset-4 hover:underline">Sign in</Link> to keep this visit in your membership history.
                        </p>
                      )}
                    </form>
                  )}
                  <div className="mt-10 flex items-center justify-between gap-3 border-t border-beige pt-6">
                    <Button variant="ghost" onClick={() => goTo(2)}>
                      <ArrowLeft className="size-4" /> Back
                    </Button>
                    {!needsSignIn && (
                      <Button type="submit" form="details-form">
                        Review booking <ArrowRight className="size-4" />
                      </Button>
                    )}
                  </div>
                </StepShell>
              )}

              {draft.step === 4 && (
                <StepShell title="Review & submit" description="Please check your booking request before sending it.">
                  {submitError && <Notice tone="danger" className="mb-6">{submitError}</Notice>}
                  <BookingSummary
                    services={selectedServices}
                    barberName={barberName}
                    date={draft.date}
                    time={draft.startTime}
                    customer={draft.details}
                    look={draft.look}
                  />
                  {props.policyText && (
                    <Notice tone="neutral" title="Booking policy" className="mt-6">
                      <p className="whitespace-pre-line">{props.policyText}</p>
                    </Notice>
                  )}
                  <Notice tone="green" className="mt-6">
                    <span className="flex gap-2">
                      <MessageCircle className="mt-0.5 size-4 shrink-0 text-green" />
                      Your booking will be saved as <strong className="mx-1 text-charcoal">pending</strong>. The barbershop confirms it — sending the WhatsApp message does not confirm the booking by itself.
                    </span>
                  </Notice>
                  <div className="mt-10 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-beige pt-6 sm:flex-row sm:items-center">
                    <Button variant="ghost" onClick={() => goTo(3)}>
                      <ArrowLeft className="size-4" /> Back
                    </Button>
                    <Button size="lg" onClick={submit} loading={submitting} disabled={!backendReady}>
                      Submit booking request
                    </Button>
                  </div>
                </StepShell>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sticky summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 space-y-4 rounded-[var(--radius-md)] border border-beige bg-surface p-6">
            <p className="eyebrow text-muted">Your booking</p>
            <ul className="space-y-2 text-sm">
              {selectedServices.length === 0 && <li className="text-muted">No services selected yet.</li>}
              {selectedServices.map((s) => (
                <li key={s.id} className="flex justify-between gap-3">
                  <span>
                    {s.name}
                    {s.target_customer !== "all" && <span className="text-muted"> · {s.target_customer === "adult" ? "Adult" : "Kids"}</span>}
                  </span>
                  <span className="tabular-nums">{formatRupiah(s.price)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-beige pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Barber</dt><dd>{draft.barberId ? barberName : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Date</dt><dd>{draft.date ?? "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Time</dt><dd>{draft.startTime ? `${draft.startTime.slice(0, 5)} WIB` : "—"}</dd></div>
            </dl>
            <div className={cn("flex items-end justify-between border-t border-beige pt-4", total === 0 && "opacity-50")}>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Total</span>
              <span className="text-2xl font-semibold text-green tabular-nums">{formatRupiah(total)}</span>
            </div>
            {!props.whatsappConfigured && (
              <p className="text-xs text-muted">WhatsApp confirmation will be available once the business number is configured.</p>
            )}
          </div>
          <ButtonLink href="/services" variant="ghost" size="sm" className="mt-3 w-full">
            View full price list
          </ButtonLink>
        </aside>
      </div>
    </div>
  );
}

function StepShell({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby="step-title">
      <h2 id="step-title" className="display-md text-charcoal">{title}</h2>
      <p className="mb-8 mt-3 text-muted">{description}</p>
      {children}
    </section>
  );
}

function StepFooter({ canNext, onNext, onBack, hint }: { canNext: boolean; onNext: () => void; onBack?: () => void; hint?: string }) {
  return (
    <div className="mt-10 flex items-center justify-between gap-3 border-t border-beige pt-6">
      {onBack ? (
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="size-4" /> Back
        </Button>
      ) : (
        <span className="text-sm text-muted">{hint}</span>
      )}
      <Button onClick={onNext} disabled={!canNext}>
        Continue <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}
