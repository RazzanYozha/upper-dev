import Image from "next/image";
import { LOGO } from "@/config/media";
import { cn } from "@/lib/utils";

/**
 * Official UPPER logo (public/brand/upper-u-logo.png), rendered exactly as
 * supplied — no recolouring, cropping or distortion. The badge's own background is
 * Heritage Green (#005248), so it sits seamlessly on green surfaces and reads as a
 * brand badge on ivory. An admin-configured logo URL takes precedence.
 */
export function Logo({
  logoUrl,
  className,
  height = 48,
  priority = false,
}: {
  logoUrl?: string | null;
  /** Kept for API compatibility; the logo is never recoloured. */
  tone?: "dark" | "light";
  className?: string;
  height?: number;
  priority?: boolean;
}) {
  const src = logoUrl || LOGO.src;
  const width = Math.round((LOGO.width / LOGO.height) * height);

  return (
    <Image
      src={src}
      alt="UPPER Barbershop"
      width={width}
      height={height}
      priority={priority}
      sizes={`${width}px`}
      className={cn("shrink-0 object-contain", className)}
      style={{ width, height }}
      unoptimized={src.endsWith(".svg")}
    />
  );
}
