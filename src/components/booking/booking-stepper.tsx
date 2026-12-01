import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function BookingStepper({ steps, current, onStep }: { steps: readonly string[]; current: number; onStep: (i: number) => void }) {
  return (
    <nav aria-label="Booking progress">
      <ol className="flex items-center gap-2">
        {steps.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => done && onStep(i)}
                disabled={!done}
                aria-current={active ? "step" : undefined}
                className="group flex min-w-0 items-center gap-2.5 disabled:cursor-default"
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors duration-300",
                    done && "border-green bg-green text-ivory group-hover:bg-green-deep",
                    active && "border-green text-green",
                    !done && !active && "border-beige-deep text-muted",
                  )}
                >
                  {done ? <Check className="size-3.5" /> : i + 1}
                </span>
                <span className={cn("hidden truncate text-xs font-semibold uppercase tracking-[0.14em] lg:block", active ? "text-charcoal" : "text-muted")}>
                  {label}
                </span>
              </button>
              {i < steps.length - 1 && <span className={cn("h-px flex-1 transition-colors duration-500", done ? "bg-green" : "bg-beige-deep")} aria-hidden />}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted lg:hidden">
        Step {current + 1} of {steps.length} · <span className="text-charcoal">{steps[current]}</span>
      </p>
    </nav>
  );
}
