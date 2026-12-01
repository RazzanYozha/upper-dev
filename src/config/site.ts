import type { ServiceCategory } from "@/lib/types";

export const SITE = {
  name: "UPPER BARBERSHOP",
  shortName: "UPPER",
  slogan: "UPPER YOUR HAIR, UPPER YOUR STYLE.",
  tagline: "Elevate Your Everyday Look.",
  description:
    "UPPER is a modern grooming destination that combines traditional barber craftsmanship with contemporary style and personalised customer experiences.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export const PRIMARY_NAV = [
  { href: "/services", label: "Services" },
  { href: "/ai-studio", label: "AI Studio" },
  { href: "/membership", label: "Be Uppermate" },
  { href: "/our-story", label: "Our Story" },
] as const;

export const CATEGORY_META: Record<
  ServiceCategory,
  { label: string; region: string; summary: string; anchor: string }
> = {
  haircut: {
    label: "Haircut",
    region: "Hair",
    summary: "Precision cuts shaped around your features, your hair and the way you live.",
    anchor: "haircut",
  },
  grooming: {
    label: "Grooming",
    region: "Beard",
    summary: "Beard shaping and finishing details that keep your look sharp between cuts.",
    anchor: "grooming",
  },
  coloring: {
    label: "Coloring",
    region: "Hair Color",
    summary: "From subtle tone to full colour and highlights, applied with a considered hand.",
    anchor: "coloring",
  },
  texture: {
    label: "Texture",
    region: "Hair Texture",
    summary: "Perming and DownPerm services that add movement or bring control to your hair.",
    anchor: "texture",
  },
};

export const TARGET_LABEL = { adult: "Adult", kids: "Kids", all: "" } as const;
