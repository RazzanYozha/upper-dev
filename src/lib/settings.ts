import { z } from "zod";

/**
 * Business settings live in the `business_settings` table as JSON values keyed by
 * `setting_key`. Every value is parsed with these schemas so a malformed row can
 * never break rendering: unknown/invalid values fall back to the defaults below.
 *
 * Defaults are deliberately empty placeholders. Real business information is
 * entered by an admin at /admin/settings.
 */

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24-hour)");

export const businessProfileSchema = z.object({
  name: z.string().trim().min(1).max(120).default("UPPER BARBERSHOP"),
  tagline: z.string().trim().max(160).default("UPPER YOUR HAIR, UPPER YOUR STYLE."),
  whatsapp: z.string().trim().max(32).default(""),
  phone: z.string().trim().max(32).default(""),
  email: z.union([z.literal(""), z.email()]).default(""),
  address: z.string().trim().max(400).default(""),
  maps_url: z.union([z.literal(""), z.url()]).default(""),
  instagram_url: z.union([z.literal(""), z.url()]).default(""),
  logo_url: z.union([z.literal(""), z.url(), z.string().startsWith("/")]).default(""),
});

const dayHoursSchema = z
  .object({ open: hhmm, close: hhmm })
  .refine((v) => v.open < v.close, { message: "Closing time must be after opening time" })
  .nullable();

export const openingHoursSchema = z.object({
  /** Keys "0" (Sunday) … "6" (Saturday). null = closed / not configured. */
  days: z.partialRecord(z.enum(["0", "1", "2", "3", "4", "5", "6"]), dayHoursSchema).default({}),
});

export const bookingRulesSchema = z.object({
  slot_interval_minutes: z.coerce.number().int().min(5).max(240).default(30),
  min_notice_minutes: z.coerce.number().int().min(0).max(10080).default(0),
  max_advance_days: z.coerce.number().int().min(1).max(365).default(30),
  allow_guest_booking: z.coerce.boolean().default(true),
  policy_text: z.string().trim().max(4000).default(""),
});

export const loyaltyRulesSchema = z.object({
  /** Points are only awarded when this is enabled AND a positive rate is configured. */
  earning_enabled: z.coerce.boolean().default(false),
  /** Spend (Rupiah) per 1 point. null = not configured. */
  rupiah_per_point: z.coerce.number().int().positive().nullable().default(null),
  redemption_enabled: z.coerce.boolean().default(false),
  /** Customer-facing explanation of the rules, written by the business. */
  rules_text: z.string().trim().max(4000).default(""),
});

export type BusinessProfile = z.infer<typeof businessProfileSchema>;
export type OpeningHours = z.infer<typeof openingHoursSchema>;
export type BookingRules = z.infer<typeof bookingRulesSchema>;
export type LoyaltyRules = z.infer<typeof loyaltyRulesSchema>;

export interface BusinessSettings {
  business_profile: BusinessProfile;
  opening_hours: OpeningHours;
  booking_rules: BookingRules;
  loyalty_rules: LoyaltyRules;
}

export const SETTINGS_SCHEMAS = {
  business_profile: businessProfileSchema,
  opening_hours: openingHoursSchema,
  booking_rules: bookingRulesSchema,
  loyalty_rules: loyaltyRulesSchema,
} as const;

export type SettingKey = keyof typeof SETTINGS_SCHEMAS;

export function parseSettings(rows: Array<{ setting_key: string; setting_value: unknown }>): BusinessSettings {
  const byKey = new Map(rows.map((r) => [r.setting_key, r.setting_value]));
  const parse = <K extends SettingKey>(key: K): BusinessSettings[K] => {
    const result = SETTINGS_SCHEMAS[key].safeParse(byKey.get(key) ?? {});
    return (result.success ? result.data : SETTINGS_SCHEMAS[key].parse({})) as BusinessSettings[K];
  };
  return {
    business_profile: parse("business_profile"),
    opening_hours: parse("opening_hours"),
    booking_rules: parse("booking_rules"),
    loyalty_rules: parse("loyalty_rules"),
  };
}

export const DEFAULT_SETTINGS: BusinessSettings = parseSettings([]);

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** Display order Monday → Sunday. */
export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export function hasOpeningHours(hours: OpeningHours): boolean {
  return Object.values(hours.days).some(Boolean);
}
