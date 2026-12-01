import Image from "next/image";
import { ImageIcon } from "lucide-react";
import type { MediaAsset } from "@/config/media";
import { cn } from "@/lib/utils";

/**
 * Renders an editorial photograph when one is configured, otherwise a refined,
 * clearly labelled placeholder so missing photography is obvious (never faked).
 */
export function ImageSlot({
  asset,
  src,
  alt,
  label,
  className,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority,
  tone = "beige",
}: {
  asset?: MediaAsset | null;
  src?: string | null;
  alt?: string;
  label: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  tone?: "beige" | "green" | "charcoal";
}) {
  const imageSrc = asset?.src ?? src ?? null;

  if (imageSrc) {
    return (
      <div className={cn("relative overflow-hidden bg-beige", className)}>
        <Image
          src={imageSrc}
          alt={asset?.alt ?? alt ?? label}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-editorial)] group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const toneClass = {
    beige: "bg-beige text-charcoal/50",
    green: "bg-ivory-dim text-charcoal/50",
    charcoal: "bg-ivory-dim text-charcoal/40",
  }[tone];

  return (
    <div
      className={cn("relative flex items-end overflow-hidden", toneClass, className)}
      role="img"
      aria-label={`${label} (photography placeholder)`}
    >
      <div className="grain absolute inset-0 opacity-60" aria-hidden />
      <div
        className="absolute inset-0 opacity-40 transition-transform duration-[1200ms] ease-[var(--ease-editorial)] group-hover:scale-105"
        style={{
          background:
            tone === "beige"
              ? "radial-gradient(120% 80% at 70% 20%, rgba(255,255,255,.55), transparent 60%)"
              : "radial-gradient(120% 80% at 70% 20%, rgba(255,255,255,.12), transparent 60%)",
        }}
        aria-hidden
      />
      <div className="relative flex w-full items-center gap-2 p-5 text-[0.6875rem] font-semibold uppercase tracking-[0.18em]">
        <ImageIcon className="size-3.5" strokeWidth={1.5} aria-hidden />
        <span>{label}</span>
        <span className="ml-auto font-normal normal-case tracking-normal opacity-80">Photo placeholder</span>
      </div>
    </div>
  );
}
