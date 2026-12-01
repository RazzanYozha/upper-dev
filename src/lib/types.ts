/**
 * Domain types mirroring the Supabase schema in supabase/migrations.
 * Monetary values are integer Rupiah.
 */

export type AppRole = "customer" | "admin";
export type ServiceCategory = "haircut" | "grooming" | "coloring" | "texture";
export type TargetCustomer = "adult" | "kids" | "all";
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";
export type PaymentStatus = "unpaid" | "paid" | "refunded";
export type MembershipStatus = "active" | "suspended";
export type PointTransactionType = "earn" | "redeem" | "adjust" | "reverse";
export type RedemptionStatus = "pending" | "fulfilled" | "cancelled";

export const SERVICE_CATEGORIES: ServiceCategory[] = ["haircut", "grooming", "coloring", "texture"];

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: AppRole;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string | null;
  price: number;
  target_customer: TargetCustomer;
  duration_minutes: number | null;
  image_url: string | null;
  is_active: boolean;
  is_description_confirmed: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Barber {
  id: string;
  name: string;
  bio: string | null;
  specialization: string | null;
  photo_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface BarberSchedule {
  id: string;
  barber_id: string;
  day_of_week: number; // 0 = Sunday
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface Booking {
  id: string;
  reference: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  barber_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  payment_status: PaymentStatus;
  total_price: number;
  notes: string | null;
  hairstyle_id: string | null;
  hairstyle_name_snapshot: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingItem {
  id: string;
  booking_id: string;
  service_id: string | null;
  service_name_snapshot: string;
  target_customer_snapshot: TargetCustomer;
  price_snapshot: number;
  quantity: number;
}

export interface BookingWithDetails extends Booking {
  barber: Pick<Barber, "id" | "name"> | null;
  booking_items: BookingItem[];
}

export interface Membership {
  id: string;
  user_id: string;
  member_code: string;
  points_balance: number;
  status: MembershipStatus;
  joined_at: string;
}

export interface PointTransaction {
  id: string;
  membership_id: string;
  booking_id: string | null;
  redemption_id: string | null;
  type: PointTransactionType;
  points: number;
  description: string;
  created_by: string | null;
  created_at: string;
}

export interface Reward {
  id: string;
  name: string;
  description: string | null;
  required_points: number;
  is_active: boolean;
  created_at: string;
}

export interface RewardRedemption {
  id: string;
  membership_id: string;
  reward_id: string | null;
  reward_name_snapshot: string;
  points_spent: number;
  status: RedemptionStatus;
  created_at: string;
}

export interface Hairstyle {
  id: string;
  name: string;
  description: string | null;
  face_shapes: string[];
  hair_types: string[];
  service_category: ServiceCategory;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface AuditLog {
  id: string;
  admin_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface AvailableSlot {
  barber_id: string;
  start_time: string;
  end_time: string;
}

/** Structured API response envelope used by all route handlers. */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

/** Result shape returned by server actions to forms. */
export type ActionState = { ok: boolean; message: string; fieldErrors?: Record<string, string[] | undefined> } | null;
