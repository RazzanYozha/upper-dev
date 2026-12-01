import { useId } from "react";
import { MODEL_PHOTO } from "@/config/media";
import { cn } from "@/lib/utils";

export type ModelRegion = "hair" | "beard" | "color" | "texture";

/**
 * Hand-placed outlines for the model photo (viewBox = photo pixels, 1122×1402).
 * These are approximate overlay regions, not AI segmentation — they are feathered
 * so the highlight reads as a soft focus area rather than a precise cut-out.
 */
const REGIONS = {
  hair: "M238,340 C226,220 320,100 462,76 C566,58 706,70 792,146 C884,222 896,338 858,428 C842,470 832,500 822,512 L776,488 C766,428 744,366 702,334 C642,300 562,290 482,308 C420,324 382,370 366,440 L356,506 L300,500 C268,452 244,404 238,340 Z",
  beard:
    "M346,520 C342,606 350,704 382,774 C422,852 492,888 562,888 C640,888 702,850 742,780 C772,718 778,622 774,520 L762,560 C744,606 722,628 692,640 C660,620 622,612 562,616 C502,612 462,622 432,640 C402,630 380,604 360,562 Z",
} as const;

/**
 * The editorial model photograph with optional region highlight and a hair-colour
 * preview (a `color` blend of the chosen tone inside the hair area). Rendered as a
 * single SVG so the blend and mask composite with the photo itself.
 */
export function ModelPhoto({
  active = null,
  hairColor = null,
  className,
  title = MODEL_PHOTO.alt,
}: {
  active?: ModelRegion | null;
  /** Hex tone to preview on the hair; null = natural. */
  hairColor?: string | null;
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const region = active === "beard" ? REGIONS.beard : active ? REGIONS.hair : null;
  const { width: w, height: h, src } = MODEL_PHOTO;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={title} className={cn("h-full w-full", className)}>
      <defs>
        <filter id={`feather-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id={`glow-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        {region && (
          <mask id={`spot-${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
            <rect width={w} height={h} fill="white" />
            <path d={region} fill="black" filter={`url(#feather-${uid})`} />
          </mask>
        )}
        <mask id={`hair-${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
          <path d={REGIONS.hair} fill="white" filter={`url(#feather-${uid})`} />
        </mask>
      </defs>

      <image href={src} width={w} height={h} preserveAspectRatio="xMidYMid slice" />

      {/* Hair colour preview */}
      <rect
        width={w}
        height={h}
        fill={hairColor ?? "transparent"}
        mask={`url(#hair-${uid})`}
        style={{ mixBlendMode: "color", opacity: hairColor ? 0.85 : 0, transition: "opacity .6s, fill .6s" }}
      />

      {/* Dim everything outside the selected region */}
      <rect
        width={w}
        height={h}
        fill="#252A28"
        mask={region ? `url(#spot-${uid})` : undefined}
        style={{ opacity: region ? 0.42 : 0, transition: "opacity .6s" }}
      />

      {/* Soft halo around the selected region */}
      {region && <path d={region} fill="none" stroke="#F7F9E5" strokeOpacity="0.55" strokeWidth="5" filter={`url(#glow-${uid})`} />}
    </svg>
  );
}
