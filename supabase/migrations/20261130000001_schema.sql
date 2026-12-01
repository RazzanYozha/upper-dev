-- =============================================================================
-- UPPER BARBERSHOP — core schema
-- Money is stored as integer Rupiah. Appointment dates/times are stored as local
-- business time (Asia/Jakarta, WIB); timestamps (created_at, …) are timestamptz.
-- =============================================================================

create extension if not exists btree_gist;

-- ---------- Enums ------------------------------------------------------------
create type public.app_role as enum ('customer', 'admin');
create type public.service_category as enum ('haircut', 'grooming', 'coloring', 'texture');
create type public.target_customer as enum ('adult', 'kids', 'all');
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed');
create type public.payment_status as enum ('unpaid', 'paid', 'refunded');
create type public.membership_status as enum ('active', 'suspended');
create type public.point_tx_type as enum ('earn', 'redeem', 'adjust', 'reverse');
create type public.redemption_status as enum ('pending', 'fulfilled', 'cancelled');

-- ---------- Helpers ----------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles ---------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text not null default '',
  phone text check (phone is null or char_length(phone) <= 32),
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);
create index profiles_email_idx on public.profiles (lower(email));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- services ---------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  category public.service_category not null,
  description text check (description is null or char_length(description) <= 1000),
  price integer not null check (price >= 0),
  target_customer public.target_customer not null default 'all',
  -- NULL = not yet confirmed by the business; booking falls back to the slot interval.
  duration_minutes integer check (duration_minutes is null or duration_minutes between 5 and 600),
  image_url text,
  is_active boolean not null default true,
  -- Seeded descriptions are neutral placeholders until an admin confirms them.
  is_description_confirmed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, target_customer)
);
create index services_category_idx on public.services (category, sort_order) where is_active;
create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();

-- ---------- barbers ----------------------------------------------------------
create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  bio text check (bio is null or char_length(bio) <= 1000),
  specialization text check (specialization is null or char_length(specialization) <= 160),
  photo_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger barbers_updated_at before update on public.barbers
  for each row execute function public.set_updated_at();

create table public.barber_schedules (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time time not null,
  is_available boolean not null default true,
  check (start_time < end_time),
  unique (barber_id, day_of_week)
);

-- ---------- hairstyles (AI Studio prototype references) ----------------------
create table public.hairstyles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 120),
  description text,
  face_shapes text[] not null default '{}',
  hair_types text[] not null default '{}',
  service_category public.service_category not null default 'haircut',
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.favorite_hairstyles (
  user_id uuid not null references auth.users (id) on delete cascade,
  hairstyle_id uuid not null references public.hairstyles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, hairstyle_id)
);

-- ---------- bookings ---------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_phone text not null check (char_length(customer_phone) between 6 and 32),
  customer_email text check (customer_email is null or char_length(customer_email) <= 254),
  barber_id uuid not null references public.barbers (id) on delete restrict,
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  status public.booking_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  total_price integer not null check (total_price >= 0),
  notes text check (notes is null or char_length(notes) <= 1000),
  hairstyle_id uuid references public.hairstyles (id) on delete set null,
  hairstyle_name_snapshot text,
  confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_time < end_time),
  -- Database-level double-booking guard: an active booking can never overlap
  -- another active booking for the same barber.
  constraint bookings_no_overlap exclude using gist (
    barber_id with =,
    tsrange(appointment_date + start_time, appointment_date + end_time, '[)') with &&
  ) where (status in ('pending', 'confirmed'))
);
create index bookings_user_idx on public.bookings (user_id, appointment_date desc);
create index bookings_date_idx on public.bookings (appointment_date, start_time);
create index bookings_status_idx on public.bookings (status);
create index bookings_barber_date_idx on public.bookings (barber_id, appointment_date);
create trigger bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

create table public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  service_name_snapshot text not null,
  target_customer_snapshot public.target_customer not null default 'all',
  price_snapshot integer not null check (price_snapshot >= 0),
  quantity integer not null default 1 check (quantity between 1 and 10)
);
create index booking_items_booking_idx on public.booking_items (booking_id);

-- ---------- membership & loyalty ---------------------------------------------
create sequence public.member_code_seq start 1;

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  member_code text not null unique,
  points_balance integer not null default 0 check (points_balance >= 0),
  status public.membership_status not null default 'active',
  joined_at timestamptz not null default now()
);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  description text check (description is null or char_length(description) <= 1000),
  required_points integer not null check (required_points > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger rewards_updated_at before update on public.rewards
  for each row execute function public.set_updated_at();

create table public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  reward_id uuid references public.rewards (id) on delete set null,
  reward_name_snapshot text not null,
  points_spent integer not null check (points_spent > 0),
  status public.redemption_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reward_redemptions_membership_idx on public.reward_redemptions (membership_id, created_at desc);
create trigger reward_redemptions_updated_at before update on public.reward_redemptions
  for each row execute function public.set_updated_at();

-- Append-only points ledger. points is signed (+earn/+adjust, -redeem/-reverse).
create table public.point_transactions (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  redemption_id uuid references public.reward_redemptions (id) on delete set null,
  type public.point_tx_type not null,
  points integer not null check (points <> 0),
  description text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index point_transactions_membership_idx on public.point_transactions (membership_id, created_at desc);
-- A booking can award points at most once, and be reversed at most once.
create unique index point_transactions_one_earn_per_booking
  on public.point_transactions (booking_id) where type = 'earn';
create unique index point_transactions_one_reverse_per_booking
  on public.point_transactions (booking_id) where type = 'reverse';

-- ---------- settings & audit -------------------------------------------------
create table public.business_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger business_settings_updated_at before update on public.business_settings
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
