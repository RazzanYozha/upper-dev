-- =============================================================================
-- UPPER — business logic (transactional, server-side, never trusts the client)
-- All SECURITY DEFINER functions pin search_path and fully qualify objects.
-- Errors are raised with stable codes in the message (e.g. 'SLOT_UNAVAILABLE')
-- which the Next.js API layer maps to user-facing messages.
-- =============================================================================

-- ---------- Roles ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- New user → profile + free membership -----------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    coalesce(new.email, ''),
    nullif(left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 32), '')
  );

  insert into public.memberships (user_id, member_code)
  values (new.id, 'UU' || lpad(nextval('public.member_code_seq')::text, 6, '0'));

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync with the auth email.
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('app.syncing_email', 'on', true);
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.sync_profile_email();

-- Customers may edit their name/phone but never their role or email.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'FORBIDDEN' using hint = 'Role changes require an administrator';
    end if;
    if new.email is distinct from old.email
       and coalesce(current_setting('app.syncing_email', true), '') <> 'on' then
      new.email := old.email;
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------- Availability -----------------------------------------------------
-- Returns bookable slots for the given date and services, derived ONLY from:
--   * configured opening hours  (business_settings.opening_hours)
--   * barber working schedules  (barber_schedules)
--   * existing active bookings  (pending / confirmed)
--   * total service duration    (services.duration_minutes, falling back to the slot interval)
--   * booking rules             (slot interval, minimum notice, maximum advance days)
-- No schedule is ever invented: if hours or schedules are missing, no slots are returned.
create or replace function public.get_available_slots(
  p_date date,
  p_service_ids uuid[],
  p_barber_id uuid default null
)
returns table (barber_id uuid, start_time time, end_time time)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_hours jsonb;
  v_rules jsonb;
  v_day jsonb;
  v_interval integer;
  v_min_notice integer;
  v_max_days integer;
  v_duration integer;
  v_service_count integer;
  v_distinct_count integer;
  v_open time;
  v_close time;
  v_dow integer := extract(dow from p_date)::integer;
  v_now timestamp := (now() at time zone 'Asia/Jakarta');
begin
  if p_date is null or p_service_ids is null then
    return;
  end if;

  select setting_value into v_hours from public.business_settings where setting_key = 'opening_hours';
  select setting_value into v_rules from public.business_settings where setting_key = 'booking_rules';

  v_interval   := coalesce((v_rules ->> 'slot_interval_minutes')::integer, 30);
  v_min_notice := coalesce((v_rules ->> 'min_notice_minutes')::integer, 0);
  v_max_days   := coalesce((v_rules ->> 'max_advance_days')::integer, 30);
  if v_interval < 5 then v_interval := 30; end if;

  if p_date < v_now::date or p_date > v_now::date + v_max_days then
    return;
  end if;

  v_day := v_hours -> 'days' -> v_dow::text;
  if v_day is null or jsonb_typeof(v_day) <> 'object' then
    return;
  end if;
  v_open  := (v_day ->> 'open')::time;
  v_close := (v_day ->> 'close')::time;

  select count(distinct x) into v_distinct_count from unnest(p_service_ids) as x;

  select count(*), sum(coalesce(s.duration_minutes, v_interval))
    into v_service_count, v_duration
  from public.services s
  where s.id = any (p_service_ids) and s.is_active;

  if v_service_count = 0 or v_service_count <> v_distinct_count then
    return;
  end if;

  return query
  with windows as (
    select b.id as w_barber,
           greatest(v_open, sch.start_time) as w_start,
           least(v_close, sch.end_time) as w_end
    from public.barbers b
    join public.barber_schedules sch
      on sch.barber_id = b.id
     and sch.day_of_week = v_dow
     and sch.is_available
    where b.is_active
      and (p_barber_id is null or b.id = p_barber_id)
  ),
  candidates as (
    select w.w_barber,
           gs as slot_start,
           gs + make_interval(mins => v_duration) as slot_end
    from windows w
    cross join lateral generate_series(
      p_date + w.w_start,
      p_date + w.w_end - make_interval(mins => v_duration),
      make_interval(mins => v_interval)
    ) as gs
    where w.w_start < w.w_end
  )
  select c.w_barber, c.slot_start::time, c.slot_end::time
  from candidates c
  where c.slot_start >= v_now + make_interval(mins => v_min_notice)
    and c.slot_end::date = p_date
    and not exists (
      select 1
      from public.bookings bk
      where bk.barber_id = c.w_barber
        and bk.appointment_date = p_date
        and bk.status in ('pending', 'confirmed')
        and tsrange(bk.appointment_date + bk.start_time, bk.appointment_date + bk.end_time, '[)')
            && tsrange(c.slot_start, c.slot_end, '[)')
    )
  order by c.slot_start, c.w_barber;
end;
$$;

-- ---------- Booking creation -------------------------------------------------
-- Validates everything server-side: guest policy, services, availability, and
-- price (computed from the database, never from the client). Status starts PENDING.
create or replace function public.create_booking(
  p_service_ids uuid[],
  p_barber_id uuid,
  p_date date,
  p_start_time time,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null,
  p_notes text default null,
  p_hairstyle_id uuid default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_rules jsonb;
  v_ids uuid[];
  v_barber uuid;
  v_end time;
  v_total integer;
  v_booking_id uuid;
  v_reference text;
  v_hairstyle_name text;
  v_result jsonb;
begin
  select setting_value into v_rules from public.business_settings where setting_key = 'booking_rules';
  if v_uid is null and not coalesce((v_rules ->> 'allow_guest_booking')::boolean, true) then
    raise exception 'GUEST_BOOKING_DISABLED';
  end if;

  v_ids := array(select distinct x from unnest(p_service_ids) as x where x is not null);
  if cardinality(v_ids) = 0 or cardinality(v_ids) > 6 then
    raise exception 'INVALID_SERVICES';
  end if;

  if char_length(trim(coalesce(p_customer_name, ''))) = 0
     or char_length(regexp_replace(coalesce(p_customer_phone, ''), '\D', '', 'g')) < 8 then
    raise exception 'INVALID_CUSTOMER';
  end if;

  -- Serialise concurrent booking attempts for the same day. The exclusion
  -- constraint on bookings is the final safeguard.
  perform pg_advisory_xact_lock(hashtext('upperu-booking:' || p_date::text));

  select s.barber_id, s.end_time
    into v_barber, v_end
  from public.get_available_slots(p_date, v_ids, p_barber_id) as s
  where s.start_time = p_start_time
  order by (
    select count(*) from public.bookings b
    where b.barber_id = s.barber_id
      and b.appointment_date = p_date
      and b.status in ('pending', 'confirmed')
  ), s.barber_id
  limit 1;

  if v_barber is null then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  select coalesce(sum(s.price), 0) into v_total
  from public.services s
  where s.id = any (v_ids) and s.is_active;

  if p_hairstyle_id is not null then
    select h.name into v_hairstyle_name from public.hairstyles h where h.id = p_hairstyle_id;
  end if;

  v_reference := 'UU' || to_char(p_date, 'YYMMDD') || '-'
                 || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.bookings (
    reference, user_id, customer_name, customer_phone, customer_email, barber_id,
    appointment_date, start_time, end_time, status, payment_status, total_price,
    notes, hairstyle_id, hairstyle_name_snapshot
  ) values (
    v_reference, v_uid, trim(p_customer_name), trim(p_customer_phone),
    nullif(trim(coalesce(p_customer_email, '')), ''), v_barber,
    p_date, p_start_time, v_end, 'pending', 'unpaid', v_total,
    nullif(trim(coalesce(p_notes, '')), ''),
    case when v_hairstyle_name is null then null else p_hairstyle_id end,
    v_hairstyle_name
  )
  returning id into v_booking_id;

  insert into public.booking_items (
    booking_id, service_id, service_name_snapshot, target_customer_snapshot, price_snapshot, quantity
  )
  select v_booking_id, s.id, s.name, s.target_customer, s.price, 1
  from public.services s
  where s.id = any (v_ids) and s.is_active;

  select jsonb_build_object(
    'id', v_booking_id,
    'reference', v_reference,
    'barber_id', v_barber,
    'barber_name', (select b.name from public.barbers b where b.id = v_barber),
    'appointment_date', p_date,
    'start_time', p_start_time,
    'end_time', v_end,
    'total_price', v_total,
    'status', 'pending',
    'hairstyle', v_hairstyle_name,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', bi.service_name_snapshot,
        'target', bi.target_customer_snapshot,
        'price', bi.price_snapshot
      ))
      from public.booking_items bi where bi.booking_id = v_booking_id
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
exception
  when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
end;
$$;

-- ---------- Admin: booking status / payment ----------------------------------
create or replace function public.admin_update_booking(
  p_booking_id uuid,
  p_status public.booking_status default null,
  p_payment_status public.payment_status default null
)
returns public.bookings
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_old public.bookings;
  v_new public.bookings;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select * into v_old from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if p_status is not null and p_status <> v_old.status then
    if not (
      (v_old.status = 'pending' and p_status in ('confirmed', 'cancelled')) or
      (v_old.status = 'confirmed' and p_status in ('completed', 'cancelled'))
    ) then
      raise exception 'INVALID_TRANSITION';
    end if;
  end if;

  if p_payment_status is not null and p_payment_status <> v_old.payment_status then
    if not (
      (v_old.payment_status = 'unpaid' and p_payment_status = 'paid') or
      (v_old.payment_status = 'paid' and p_payment_status = 'refunded')
    ) then
      raise exception 'INVALID_TRANSITION';
    end if;
    if p_payment_status = 'paid' and coalesce(p_status, v_old.status) = 'cancelled' then
      raise exception 'INVALID_TRANSITION';
    end if;
  end if;

  -- Nothing to change: avoid touching the row or writing a noisy audit entry.
  if coalesce(p_status, v_old.status) = v_old.status
     and coalesce(p_payment_status, v_old.payment_status) = v_old.payment_status then
    return v_old;
  end if;

  update public.bookings
  set status = coalesce(p_status, status),
      payment_status = coalesce(p_payment_status, payment_status),
      confirmed_at = case when p_status = 'confirmed' and v_old.status <> 'confirmed' then now() else confirmed_at end,
      completed_at = case when p_status = 'completed' and v_old.status <> 'completed' then now() else completed_at end,
      cancelled_at = case when p_status = 'cancelled' and v_old.status <> 'cancelled' then now() else cancelled_at end,
      paid_at = case when p_payment_status = 'paid' and v_old.payment_status <> 'paid' then now() else paid_at end
  where id = p_booking_id
  returning * into v_new;

  insert into public.audit_logs (admin_id, action, entity_type, entity_id, details)
  values (
    auth.uid(), 'booking.update', 'booking', p_booking_id::text,
    jsonb_build_object(
      'reference', v_old.reference,
      'status', jsonb_build_object('from', v_old.status, 'to', v_new.status),
      'payment_status', jsonb_build_object('from', v_old.payment_status, 'to', v_new.payment_status)
    )
  );

  return v_new;
end;
$$;

-- ---------- Loyalty ledger ---------------------------------------------------
-- The ledger is the source of truth; memberships.points_balance is maintained by
-- this trigger. The CHECK (points_balance >= 0) rejects any overdraft.
create or replace function public.apply_point_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.memberships
  set points_balance = points_balance + new.points
  where id = new.membership_id;
  return new;
end;
$$;

create trigger point_transactions_apply
  after insert on public.point_transactions
  for each row execute function public.apply_point_transaction();

-- Awards points for a completed + paid booking, using the configurable rule.
-- Awards nothing unless earning is enabled and a positive rate is configured.
-- The partial unique index guarantees at most one award per booking.
create or replace function public.award_booking_points(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_membership public.memberships;
  v_rules jsonb;
  v_rate integer;
  v_points integer;
begin
  select * into v_booking from public.bookings where id = p_booking_id;
  if not found or v_booking.user_id is null
     or v_booking.status <> 'completed' or v_booking.payment_status <> 'paid' then
    return;
  end if;

  select * into v_membership from public.memberships where user_id = v_booking.user_id for update;
  if not found or v_membership.status <> 'active' then
    return;
  end if;

  select setting_value into v_rules from public.business_settings where setting_key = 'loyalty_rules';
  if not coalesce((v_rules ->> 'earning_enabled')::boolean, false) then
    return;
  end if;

  v_rate := nullif(v_rules ->> 'rupiah_per_point', '')::integer;
  if v_rate is null or v_rate <= 0 then
    return;
  end if;

  v_points := v_booking.total_price / v_rate;
  if v_points <= 0 then
    return;
  end if;

  insert into public.point_transactions (membership_id, booking_id, type, points, description)
  values (v_membership.id, v_booking.id, 'earn', v_points, 'Points earned · booking ' || v_booking.reference)
  on conflict (booking_id) where type = 'earn' do nothing;
end;
$$;

-- Reverses previously earned points when a paid booking is refunded.
create or replace function public.reverse_booking_points(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_earn public.point_transactions;
  v_balance integer;
  v_points integer;
  v_reference text;
begin
  select * into v_earn from public.point_transactions
  where booking_id = p_booking_id and type = 'earn';
  if not found then
    return;
  end if;

  select points_balance into v_balance from public.memberships where id = v_earn.membership_id for update;
  v_points := least(v_earn.points, coalesce(v_balance, 0));
  if v_points <= 0 then
    return;
  end if;

  select reference into v_reference from public.bookings where id = p_booking_id;

  insert into public.point_transactions (membership_id, booking_id, type, points, description)
  values (v_earn.membership_id, p_booking_id, 'reverse', -v_points, 'Points reversed · refunded booking ' || coalesce(v_reference, ''))
  on conflict (booking_id) where type = 'reverse' do nothing;
end;
$$;

create or replace function public.handle_booking_points()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is null then
    return new;
  end if;

  if new.status = 'completed' and new.payment_status = 'paid'
     and not (old.status = 'completed' and old.payment_status = 'paid') then
    perform public.award_booking_points(new.id);
  elsif new.payment_status = 'refunded' and old.payment_status <> 'refunded' then
    perform public.reverse_booking_points(new.id);
  end if;

  return new;
end;
$$;

create trigger bookings_points
  after update of status, payment_status on public.bookings
  for each row execute function public.handle_booking_points();

-- ---------- Rewards ----------------------------------------------------------
create or replace function public.redeem_reward(p_reward_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_rules jsonb;
  v_membership public.memberships;
  v_reward public.rewards;
  v_redemption_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select setting_value into v_rules from public.business_settings where setting_key = 'loyalty_rules';
  if not coalesce((v_rules ->> 'redemption_enabled')::boolean, false) then
    raise exception 'REDEMPTION_DISABLED';
  end if;

  select * into v_membership from public.memberships where user_id = v_uid for update;
  if not found then
    raise exception 'NO_MEMBERSHIP';
  end if;
  if v_membership.status <> 'active' then
    raise exception 'MEMBERSHIP_INACTIVE';
  end if;

  select * into v_reward from public.rewards where id = p_reward_id and is_active;
  if not found then
    raise exception 'REWARD_UNAVAILABLE';
  end if;

  if v_membership.points_balance < v_reward.required_points then
    raise exception 'INSUFFICIENT_POINTS';
  end if;

  insert into public.reward_redemptions (membership_id, reward_id, reward_name_snapshot, points_spent, status)
  values (v_membership.id, v_reward.id, v_reward.name, v_reward.required_points, 'pending')
  returning id into v_redemption_id;

  insert into public.point_transactions (membership_id, redemption_id, type, points, description)
  values (v_membership.id, v_redemption_id, 'redeem', -v_reward.required_points, 'Reward redeemed · ' || v_reward.name);

  return jsonb_build_object(
    'redemption_id', v_redemption_id,
    'reward', v_reward.name,
    'points_spent', v_reward.required_points,
    'balance', v_membership.points_balance - v_reward.required_points
  );
end;
$$;

create or replace function public.admin_update_redemption(
  p_redemption_id uuid,
  p_status public.redemption_status
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_red public.reward_redemptions;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select * into v_red from public.reward_redemptions where id = p_redemption_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;
  if v_red.status <> 'pending' or p_status = 'pending' then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.reward_redemptions set status = p_status where id = p_redemption_id;

  if p_status = 'cancelled' then
    insert into public.point_transactions (membership_id, redemption_id, type, points, description, created_by)
    values (v_red.membership_id, v_red.id, 'adjust', v_red.points_spent,
            'Points returned · cancelled redemption of ' || v_red.reward_name_snapshot, auth.uid());
  end if;

  insert into public.audit_logs (admin_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'redemption.' || p_status::text, 'reward_redemption', p_redemption_id::text,
          jsonb_build_object('reward', v_red.reward_name_snapshot, 'points', v_red.points_spent));
end;
$$;

create or replace function public.admin_adjust_points(
  p_membership_id uuid,
  p_points integer,
  p_reason text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  if p_points is null or p_points = 0 or abs(p_points) > 1000000 then
    raise exception 'INVALID_POINTS';
  end if;
  if char_length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'REASON_REQUIRED';
  end if;

  begin
    insert into public.point_transactions (membership_id, type, points, description, created_by)
    values (p_membership_id, 'adjust', p_points, 'Adjustment · ' || trim(p_reason), auth.uid());
  exception
    when check_violation then
      raise exception 'INSUFFICIENT_POINTS';
    when foreign_key_violation then
      raise exception 'NOT_FOUND';
  end;

  insert into public.audit_logs (admin_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'points.adjust', 'membership', p_membership_id::text,
          jsonb_build_object('points', p_points, 'reason', trim(p_reason)));
end;
$$;

-- ---------- Execute privileges ----------------------------------------------
-- Internal functions must never be callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_profile_email() from public, anon, authenticated;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
revoke execute on function public.apply_point_transaction() from public, anon, authenticated;
revoke execute on function public.award_booking_points(uuid) from public, anon, authenticated;
revoke execute on function public.reverse_booking_points(uuid) from public, anon, authenticated;
revoke execute on function public.handle_booking_points() from public, anon, authenticated;

-- Admin functions check is_admin() internally; customers/anon cannot use them.
revoke execute on function public.admin_update_booking(uuid, public.booking_status, public.payment_status) from public, anon;
revoke execute on function public.admin_update_redemption(uuid, public.redemption_status) from public, anon;
revoke execute on function public.admin_adjust_points(uuid, integer, text) from public, anon;
revoke execute on function public.redeem_reward(uuid) from public, anon;

grant execute on function public.get_available_slots(date, uuid[], uuid) to anon, authenticated;
grant execute on function public.create_booking(uuid[], uuid, date, time, text, text, text, text, uuid) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
