/**
 * Editorial photography manifest.
 *
 * Slots set to `null` render a clearly labelled placeholder
 * (see components/brand/image-slot.tsx) until photography is supplied.
 *
 * To add photography: place files in /public/images and set the path here, e.g.
 *   hero: { src: "/images/hero.jpg", alt: "…" }
 *
 * Art direction (from the brand brief): one consistent studio series — male model,
 * well-groomed full beard, thick textured styled hair, neutral studio backdrop,
 * natural skin texture, sophisticated soft lighting.
 */
export interface MediaAsset {
  src: string;
  alt: string;
}

type Slot = MediaAsset | null;

/** Primary editorial model photograph (supplied by the business). */
export const MODEL_PHOTO = {
  src: "/images/model.jpg",
  width: 1122,
  height: 1402,
  alt: "UPPER model with thick, textured curly hair and a well-groomed full beard, photographed in the studio",
} as const;

export const MEDIA: {
  hero: Slot;
  intro: Slot;
  aiStudio: Slot;
  membership: Slot;
  story: Slot;
  categories: Record<"haircut" | "grooming" | "coloring" | "texture", Slot>;
  gallery: Array<{ key: string; label: string; asset: Slot }>;
} = {
  hero: { src: MODEL_PHOTO.src, alt: MODEL_PHOTO.alt },
  intro: null,
  aiStudio: { src: MODEL_PHOTO.src, alt: MODEL_PHOTO.alt },
  membership: null,
  story: null,
  categories: {
    haircut: null,
    grooming: null,
    coloring: null,
    texture: null,
  },
  gallery: [
    { key: "haircut", label: "Haircut", asset: null },
    { key: "beard", label: "Beard Grooming", asset: null },
    { key: "coloring", label: "Coloring", asset: null },
    { key: "perming", label: "Perming", asset: null },
    { key: "downperm", label: "DownPerm", asset: null },
  ],
};

/**
 * Official UPPER logo, supplied by the business. Used unaltered everywhere.
 * An admin can override it with a logo URL in Business Settings.
 */
export const LOGO: { src: string; width: number; height: number } = {
  src: "/brand/upper-u-logo.png",
  width: 471,
  height: 471,
};
