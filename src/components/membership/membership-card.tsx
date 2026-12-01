"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { PointerEvent } from "react";
import { Logo } from "@/components/brand/logo";
import { cn, formatDate } from "@/lib/utils";

/** Premium digital membership card with a subtle pointer tilt. */
export function MembershipCard({
  name,
  memberCode,
  since,
  status = "active",
  sample = false,
  className,
}: {
  name: string;
  memberCode: string;
  since: string; // ISO date
  status?: "active" | "suspended";
  sample?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [6, -6]), { stiffness: 150, damping: 18 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-8, 8]), { stiffness: 150, damping: 18 });
  const sheenX = useTransform(x, [-0.5, 0.5], ["0%", "100%"]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div className={cn("[perspective:1200px]", className)}>
      <motion.div
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="relative aspect-[1.586/1] w-full overflow-hidden rounded-[14px] bg-green p-6 text-ivory shadow-[0_30px_60px_-30px_rgb(0_61_54/0.7)] sm:p-8"
        aria-label={`UPPER Uppermate membership card for ${name}, member ${memberCode}`}
        role="img"
      >
        {/* texture + sheen */}
        <div className="grain pointer-events-none absolute inset-0 opacity-30" aria-hidden />
        <svg className="pointer-events-none absolute -right-16 -top-16 size-72 text-ivory/[0.07]" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="100" cy="100" r="76" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="100" cy="100" r="54" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
        <motion.div
          className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-ivory/10 to-transparent"
          style={{ left: sheenX, x: "-50%" }}
          aria-hidden
        />

        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 leading-none">
              <Logo height={68} className="-m-2" />
              <p className="text-[0.5625rem] font-semibold tracking-[0.36em] text-ivory/75">BE<br />UPPERMATE</p>
            </div>
            <span
              className={cn(
                "rounded-full border px-2.5 py-1 text-[0.5625rem] font-semibold uppercase tracking-[0.2em]",
                status === "active" ? "border-ivory/40 text-ivory" : "border-[#f3c9a0]/60 text-[#f3c9a0]",
              )}
            >
              {sample ? "Sample" : status}
            </span>
          </div>

          <div className="space-y-4">
            <p className="font-serif text-2xl leading-tight sm:text-3xl">{name}</p>
            <div className="flex items-end justify-between gap-4 text-[0.625rem] uppercase tracking-[0.2em] text-ivory/65">
              <div>
                <p>Member ID</p>
                <p className="mt-1 font-sans text-sm font-semibold tracking-[0.18em] text-ivory">{memberCode}</p>
              </div>
              <div className="text-right">
                <p>Member since</p>
                <p className="mt-1 font-sans text-sm font-semibold tracking-normal text-ivory">
                  {formatDate(since, { month: "short", year: "numeric" })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
