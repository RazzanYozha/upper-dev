import { z } from "zod";

export const uuid = z.uuid({ message: "Invalid identifier" });
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");
export const hhmmTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time");

/** Indonesian-friendly phone validation: 8–15 digits, optional +, spaces or dashes. */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, "WhatsApp number is required")
  .max(32)
  .refine((v) => /^\+?[\d\s-]{8,20}$/.test(v) && v.replace(/\D/g, "").length >= 8 && v.replace(/\D/g, "").length <= 15, {
    message: "Enter a valid WhatsApp number, e.g. 0812 3456 7890",
  });

export const customerDetailsSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  phone: phoneSchema,
  email: z.union([z.literal(""), z.email("Enter a valid email address").max(254)]).default(""),
  notes: z.string().trim().max(1000, "Notes can be up to 1000 characters").default(""),
});

export type CustomerDetails = z.infer<typeof customerDetailsSchema>;

export const createBookingSchema = customerDetailsSchema.extend({
  serviceIds: z.array(uuid).min(1, "Select at least one service").max(6),
  barberId: uuid.nullable(), // null = next available barber
  date: isoDate,
  startTime: hhmmTime,
  hairstyleId: uuid.nullable().optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const availabilityQuerySchema = z.object({
  date: isoDate,
  services: z
    .string()
    .transform((v) => v.split(",").filter(Boolean))
    .pipe(z.array(uuid).min(1).max(6)),
  barber: z.union([z.literal("any"), uuid]).default("any"),
});

export const adminBookingUpdateSchema = z
  .object({
    status: z.enum(["confirmed", "cancelled", "completed"]).optional(),
    payment_status: z.enum(["paid", "refunded"]).optional(),
  })
  .refine((v) => v.status || v.payment_status, { message: "Nothing to update" });
