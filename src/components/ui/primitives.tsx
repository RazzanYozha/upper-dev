import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Card ---------- */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-[var(--radius-md)] border border-beige bg-surface shadow-[var(--shadow-soft)]", className)}
      {...props}
    />
  );
}

/* ---------- Badge ---------- */
type Tone = "neutral" | "green" | "warning" | "danger" | "outline" | "solid";
const tones: Record<Tone, string> = {
  neutral: "bg-beige text-charcoal",
  green: "bg-green/10 text-green",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger/10 text-danger",
  outline: "border border-charcoal/20 text-charcoal",
  solid: "bg-green text-ivory",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[var(--radius-sm)] bg-beige/80", className)} aria-hidden />;
}

/* ---------- Empty state ---------- */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-[var(--radius-md)] border border-dashed border-beige-deep px-6 py-14 text-center",
        className,
      )}
    >
      {Icon && (
        <span className="flex size-12 items-center justify-center rounded-full bg-beige/70 text-green">
          <Icon className="size-5" strokeWidth={1.5} />
        </span>
      )}
      <div className="max-w-md space-y-2">
        <p className="font-serif text-2xl font-medium text-charcoal">{title}</p>
        {description && <div className="text-sm leading-relaxed text-muted">{description}</div>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Notice (inline alert) ---------- */
export function Notice({
  tone = "neutral",
  title,
  children,
  className,
}: {
  tone?: "neutral" | "green" | "warning" | "danger";
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const toneClass = {
    neutral: "border-beige-deep bg-beige/40",
    green: "border-green/25 bg-green/5",
    warning: "border-warning/35 bg-warning/10",
    danger: "border-danger/30 bg-danger/5",
  }[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("rounded-[var(--radius-sm)] border px-4 py-3 text-sm", toneClass, className)}>
      {title && <p className="mb-1 font-semibold text-charcoal">{title}</p>}
      <div className="leading-relaxed text-charcoal-soft">{children}</div>
    </div>
  );
}

/* ---------- Placeholder marker for unconfigured business info ---------- */
export function Placeholder({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted italic">
      <span className="size-1.5 rounded-full bg-warning/70" aria-hidden />
      {children}
    </span>
  );
}
