-- =============================================================================
-- UPPER — Row Level Security
-- Principles:
--   * Every table has RLS enabled. Default is deny.
--   * Customers can only read their own profile, bookings, membership and ledger.
--   * Bookings, points and redemptions are only written through SECURITY DEFINER
--     functions (create_booking, admin_update_booking, redeem_reward, …) — there
--     are no direct INSERT/UPDATE policies for customers on these tables.
--   * Admin access is decided by public.is_admin(), which reads profiles.role.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.barber_schedules enable row level security;
alter table public.hairstyles enable row level security;
alter table public.favorite_hairstyles enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;
alter table public.memberships enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.point_transactions enable row level security;
alter table public.business_settings enable row level security;
alter table public.audit_logs enable row level security;

-- ---------- profiles ---------------------------------------------------------
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles: update own or admin" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
-- (role/email changes by non-admins are blocked by the protect_profile_fields trigger)

-- ---------- public catalogue -------------------------------------------------
-- Readable by everyone; the app filters on is_active for public views. Inactive
-- rows stay readable so historical bookings can still show barber names.
create policy "services: public read" on public.services
  for select to anon, authenticated using (true);
create policy "services: admin write" on public.services
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "barbers: public read" on public.barbers
  for select to anon, authenticated using (true);
create policy "barbers: admin write" on public.barbers
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "barber_schedules: public read" on public.barber_schedules
  for select to anon, authenticated using (true);
create policy "barber_schedules: admin write" on public.barber_schedules
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "hairstyles: public read" on public.hairstyles
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "hairstyles: admin write" on public.hairstyles
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "rewards: read active or admin" on public.rewards
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "rewards: admin write" on public.rewards
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "business_settings: public read" on public.business_settings
  for select to anon, authenticated using (true);
create policy "business_settings: admin write" on public.business_settings
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- favourites -------------------------------------------------------
create policy "favorite_hairstyles: own" on public.favorite_hairstyles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "favorite_hairstyles: admin read" on public.favorite_hairstyles
  for select to authenticated using ((select public.is_admin()));

-- ---------- bookings ---------------------------------------------------------
create policy "bookings: read own or admin" on public.bookings
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
-- Inserts happen only via create_booking(); status changes only via admin_update_booking().
create policy "bookings: admin update notes" on public.bookings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "booking_items: read via booking" on public.booking_items
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.user_id = (select auth.uid()) or (select public.is_admin()))
  ));

-- ---------- membership & ledger ---------------------------------------------
create policy "memberships: read own or admin" on public.memberships
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "memberships: admin update status" on public.memberships
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "point_transactions: read own or admin" on public.point_transactions
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.memberships m where m.id = membership_id and m.user_id = (select auth.uid()))
  );

create policy "reward_redemptions: read own or admin" on public.reward_redemptions
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.memberships m where m.id = membership_id and m.user_id = (select auth.uid()))
  );

-- ---------- audit ------------------------------------------------------------
create policy "audit_logs: admin read" on public.audit_logs
  for select to authenticated using ((select public.is_admin()));
create policy "audit_logs: admin insert" on public.audit_logs
  for insert to authenticated
  with check ((select public.is_admin()) and admin_id = (select auth.uid()));

-- Column-level hardening. Supabase grants table-wide privileges to the API roles,
-- and a column REVOKE does not override a table grant, so revoke at table level and
-- grant back only the columns that may be written directly.

-- points_balance can only change through the ledger trigger.
revoke insert, update, delete on public.memberships from authenticated, anon;
grant update (status) on public.memberships to authenticated;

-- The ledger and redemptions are append-only from the API's point of view.
revoke insert, update, delete on public.point_transactions from authenticated, anon;
revoke insert, update, delete on public.reward_redemptions from authenticated, anon;

-- Bookings: created by create_booking(), status/payment by admin_update_booking().
-- Admins may edit notes directly; nothing else (price, owner, slot, status).
revoke insert, update, delete on public.bookings from authenticated, anon;
grant update (notes) on public.bookings to authenticated;
revoke insert, update, delete on public.booking_items from authenticated, anon;

-- Profiles are created by the auth trigger; customers edit name/phone only.
revoke insert, delete on public.profiles from authenticated, anon;
revoke update on public.profiles from anon;

-- Audit log is append-only.
revoke update, delete on public.audit_logs from authenticated, anon;
