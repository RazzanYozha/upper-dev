-- =============================================================================
-- UPPER — initial data
-- * Services: the exact confirmed price list. Durations are NULL (not confirmed)
--   and descriptions are neutral placeholders flagged for admin review.
-- * Business settings: empty placeholders — no address, hours or rules invented.
-- * Hairstyles: generic reference styles used by the AI Studio prototype.
-- * No barbers and no rewards are seeded (to be created by an admin).
-- Idempotent: safe to re-run.
-- =============================================================================

insert into public.services (name, category, target_customer, price, description, sort_order) values
  ('Basic Cut',       'haircut',  'adult', 50000,  'A clean, well-shaped haircut.', 10),
  ('Basic Cut',       'haircut',  'kids',  40000,  'A clean, well-shaped haircut for kids.', 11),
  ('Premium Cut',     'haircut',  'adult', 65000,  'A haircut with additional attention to detail.', 20),
  ('Premium Cut',     'haircut',  'kids',  50000,  'A haircut with additional attention to detail, for kids.', 21),
  ('Executive Cut',   'haircut',  'adult', 80000,  'Our most comprehensive haircut service.', 30),
  ('Executive Cut',   'haircut',  'kids',  60000,  'Our most comprehensive haircut service, for kids.', 31),
  ('Beard Grooming',  'grooming', 'all',   20000,  'Beard shaping and grooming.', 40),
  ('Add-on Grooming', 'grooming', 'all',   10000,  'An additional grooming service added to your visit.', 50),
  ('Hair Coloring',   'coloring', 'all',   350000, 'Full hair colouring service.', 60),
  ('Highlight',       'coloring', 'all',   250000, 'Highlighting service.', 70),
  ('Basic Coloring',  'coloring', 'all',   100000, 'An entry-level colouring service.', 80),
  ('Perming',         'texture',  'all',   200000, 'A perm to add texture and movement.', 90),
  ('DownPerm',        'texture',  'all',   100000, 'A DownPerm to keep the sides close and controlled.', 100)
on conflict (name, target_customer) do nothing;

insert into public.business_settings (setting_key, setting_value) values
  ('business_profile', jsonb_build_object(
      'name', 'UPPER BARBERSHOP',
      'tagline', 'UPPER YOUR HAIR, UPPER YOUR STYLE.',
      'whatsapp', '', 'phone', '', 'email', '',
      'address', '', 'maps_url', '', 'instagram_url', '', 'logo_url', '')),
  ('opening_hours', jsonb_build_object('days', jsonb_build_object(
      '0', null, '1', null, '2', null, '3', null, '4', null, '5', null, '6', null))),
  ('booking_rules', jsonb_build_object(
      'slot_interval_minutes', 30,
      'min_notice_minutes', 0,
      'max_advance_days', 30,
      'allow_guest_booking', true,
      'policy_text', '')),
  ('loyalty_rules', jsonb_build_object(
      'earning_enabled', false,
      'rupiah_per_point', null,
      'redemption_enabled', false,
      'rules_text', ''))
on conflict (setting_key) do nothing;

insert into public.hairstyles (name, description, face_shapes, hair_types, service_category, sort_order) values
  ('Textured Crop',
   'Short, choppy texture on top with a clean taper. Low maintenance with a modern edge.',
   array['oval','round','square','heart'], array['straight','wavy','thick'], 'haircut', 10),
  ('Classic Side Part',
   'A timeless, structured part that brings order and polish to an everyday look.',
   array['oval','square','oblong'], array['straight','wavy'], 'haircut', 20),
  ('Modern Quiff',
   'Volume swept up and back from the forehead to add height and presence.',
   array['round','square','heart'], array['straight','wavy','thick'], 'haircut', 30),
  ('Soft Fringe',
   'Forward-styled length that softens the forehead and balances longer faces.',
   array['oblong','heart','oval'], array['straight','wavy','fine'], 'haircut', 40),
  ('Natural Perm Waves',
   'Relaxed, defined movement for fuller-looking hair with an effortless finish.',
   array['oval','oblong','square'], array['straight','fine','thick'], 'texture', 50),
  ('Sculpted Full Beard',
   'A full beard shaped to sharpen the jawline and frame the face.',
   array['round','oval','heart'], array['thick','wavy','straight'], 'grooming', 60)
on conflict (name) do nothing;
