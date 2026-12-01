import { z } from "zod";
import { uuid } from "./booking";

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable());
const optionalInt = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int().min(min).max(max).nullable());

export const serviceFormSchema = z.object({
  id: uuid.optional().or(z.literal("").transform(() => undefined)),
  name: z.string().trim().min(1, "Name is required").max(120),
  category: z.enum(["haircut", "grooming", "coloring", "texture"]),
  target_customer: z.enum(["adult", "kids", "all"]),
  price: z.coerce.number({ message: "Enter a price" }).int("Use whole Rupiah").min(0).max(100_000_000),
  description: optionalText(1000),
  duration_minutes: optionalInt(5, 600),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
  is_active: checkbox,
  is_description_confirmed: checkbox,
});

export const barberFormSchema = z.object({
  id: uuid.optional().or(z.literal("").transform(() => undefined)),
  name: z.string().trim().min(1, "Name is required").max(120),
  specialization: optionalText(160),
  bio: optionalText(1000),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
  is_active: checkbox,
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const scheduleSchema = z
  .array(
    z
      .object({
        day_of_week: z.number().int().min(0).max(6),
        is_available: z.boolean(),
        start_time: hhmm,
        end_time: hhmm,
      })
      .refine((d) => !d.is_available || d.start_time < d.end_time, { message: "End time must be after start time" }),
  )
  .length(7);

export const rewardFormSchema = z.object({
  id: uuid.optional().or(z.literal("").transform(() => undefined)),
  name: z.string().trim().min(1, "Name is required").max(120),
  description: optionalText(1000),
  required_points: z.coerce.number().int().min(1, "Must be at least 1 point").max(1_000_000),
  is_active: checkbox,
});

export const adjustPointsSchema = z.object({
  membership_id: uuid,
  points: z.coerce.number().int().refine((v) => v !== 0, "Enter a non-zero amount").refine((v) => Math.abs(v) <= 1_000_000, "Too large"),
  reason: z.string().trim().min(3, "Please give a reason").max(300),
});

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
