# UPPER BARBERSHOP — Web Platform

**UPPER YOUR HAIR, UPPER YOUR STYLE.**

Premium grooming website with a public brand site, a hybrid booking system (database + WhatsApp), a free membership programme with a points ledger, and an admin dashboard.

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components, Partial Prefetching, `proxy.ts`) |
| UI | React 19, TypeScript, Tailwind CSS 4, Motion, Lucide |
| Data | Supabase PostgreSQL + Auth + Storage, Row Level Security |
| Validation | Zod 4, React Hook Form |
| Hosting | Vercel + Supabase |

---

## 1. Quick start

```bash
npm install
cp .env.example .env.local   # fill in values (section 2)
npm run dev                  # http://localhost:3000
```

Without Supabase variables the public site still renders. Services and AI Studio references fall back to a copy of the seed data in `src/lib/data/fallback.ts`. Accounts, booking submission and admin show clear "not configured" states.

Checks:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## 2. Environment variables

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Publishable key, or the legacy key via `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `NEXT_PUBLIC_SITE_URL` | yes in production | Used for auth email links, sitemap and Open Graph |

The **service-role key is not used anywhere**. Every query runs as the anonymous or signed-in user, and RLS plus `SECURITY DEFINER` functions enforce access.

## 3. Database setup (Supabase)

Migrations live in `supabase/migrations` and must run in order:

| File | Contents |
|---|---|
| `…01_schema.sql` | Tables, enums, indexes, double-booking exclusion constraint |
| `…02_functions.sql` | Availability, booking creation, admin status changes, points ledger, rewards, auth triggers |
| `…03_rls.sql` | RLS policies and column-level grants |
| `…04_storage.sql` | Public `media` bucket (admin-write only) |
| `…05_seed_initial_data.sql` | Exact price list, empty business settings, AI Studio reference styles |

Apply them with the Supabase CLI:

```bash
npx supabase link --project-ref YOUR-PROJECT-REF
npx supabase db push
```

Alternatively, paste each file into the SQL editor in order.

**Auth configuration** (Supabase → Authentication → URL Configuration):

- Site URL: your `NEXT_PUBLIC_SITE_URL`.
- Redirect URLs: add `https://YOUR-DOMAIN/auth/confirm`, plus `http://localhost:3000/auth/confirm` for development.

**Create the first admin.** Register normally on the site, then run this in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'owner@example.com';
```

A trigger stops customers from changing their own role. Changes from the SQL editor are allowed.

## 4. Architecture

```
src/
  app/
    (site)/          Public pages: home, services, ai-studio, membership, our-story, booking
    (auth)/          login, register, forgot/reset password + server actions
    account/         Customer dashboard (auth-gated)
    admin/           Admin dashboard (role-gated) + server actions
    api/             Route handlers (services, availability, bookings, membership, points, rewards, favourites)
    auth/confirm/    Email-link handler (signup confirmation, password recovery)
  components/        UI primitives, layout, brand, services, booking, ai-studio, membership, admin
  config/            Site navigation/copy and the photography/logo manifest
  lib/
    data/            Data access layer: catalog (cached), auth, account, admin
    supabase/        Server / browser / public clients
    validation/      Zod schemas shared by client and server
    settings.ts      Business-settings schemas and defaults
  proxy.ts           Session refresh + coarse redirect for /account and /admin
supabase/migrations  Schema, functions, RLS, storage, seed
```

**Rendering.** Public catalogue data (services, barbers, settings, hairstyles, rewards) is read through `'use cache'` functions with cache tags, so public pages prerender. Admin mutations call `updateTag()`, which publishes changes immediately. Anything that reads the session renders behind `<Suspense>`.

### Security model

- **Defence in depth.** `proxy.ts` redirects signed-out visitors. Every protected page, Server Action and Route Handler then re-checks the user or admin role through `lib/data/auth.ts`, and RLS enforces it again in the database.
- **Bookings** are created only through `create_booking()`. That function:
  - validates guest policy, services and availability;
  - computes the price from the database (client prices are never accepted);
  - snapshots service names and prices into `booking_items`.
- **Double booking** is prevented three ways: an advisory lock, a re-check of availability inside the transaction, and the `bookings_no_overlap` exclusion constraint.
- **Status changes** go through `admin_update_booking()`. It enforces valid transitions, sets timestamps and writes an audit-log entry.
- **Points** live in an append-only ledger (`point_transactions`), and a trigger maintains `memberships.points_balance`, which has a `>= 0` check.
  - Points are awarded only when a booking is completed **and** paid.
  - A partial unique index allows one award per booking.
  - A refund reverses the award.
- **Customers** can edit only their name and phone. Direct writes to bookings, the ledger, balances and redemptions are revoked at grant level.
- **AI Studio** asks for camera access only after the customer opts in. All analysis runs in the browser (MediaPipe WASM + models self-hosted in `public/mediapipe`); the camera stream and captured photo are never uploaded or stored, and the camera is stopped on capture or when leaving the page.

### Booking availability

`get_available_slots(date, service_ids, barber_id?)` returns slots derived only from:
- configured opening hours (Business Settings);
- barber weekly schedules;
- existing pending or confirmed bookings;
- total service duration;
- booking rules: slot interval, minimum notice, maximum days ahead.

Services without a confirmed duration use the slot interval as their length. With no hours or schedules configured, no slots are shown — nothing is invented.

## 5. Business information still required

Clearly labelled placeholders are shown on the site until each item is provided:

| Item | Where to set it |
|---|---|
| ~~Official logo file~~ | Done: `public/brand/upper-u-logo.png` (used unaltered; also the favicon and Open Graph image) |
| Editorial photography | Model photo done (`public/images/model.jpg`, source `fotomodel.png`). Still needed: service category, gallery, Our Story and hairstyle reference photos (`src/config/media.ts`, Admin) |
| Address, Google Maps link, WhatsApp, phone, email, Instagram | Admin → Settings → Business profile |
| Opening hours | Admin → Settings → Opening hours |
| Barber profiles, photos and weekly schedules | Admin → Barbers |
| Service durations and confirmed descriptions | Admin → Services (seeded descriptions are flagged "unconfirmed") |
| Loyalty earning rate, redemption policy, programme text | Admin → Settings → Loyalty (earning and redemption are **off** by default) |
| Rewards catalogue | Admin → Rewards |
| Booking policy text, guest-booking choice | Admin → Settings → Booking rules |
| Brand history for Our Story | `src/app/(site)/our-story/page.tsx` (currently philosophy and values only) |

## 6. Scope notes

- **AI Studio — live, free, on-device.**
  - *Live face shape:* MediaPipe Face Landmarker tracks 478 face points; `src/lib/face/face-shape.ts` estimates oval/round/square/oblong/heart from proportions (length, cheekbones, jaw, forehead, chin) and shows soft scores. It is presented as an estimate.
  - *Capture + hair colour try-on:* MediaPipe hair segmentation finds the hair; `src/lib/face/hair-color.ts` recolours it on-device (Natural, Espresso, Ash Brown, Copper, Ash Grey; intensity; hold-to-compare).
  - *Recommendations:* styles from the `hairstyles` table matching the detected shape, with "Book this look".
  - *Limitation:* changing the haircut shape itself requires a generative image API (paid). `LiveStudio` keeps the edit step isolated so a provider can be added later.
  - *Fallback:* if the camera is blocked/unavailable, customers can use the illustrated demo flow.
  - Camera access requires HTTPS (or `localhost`). To test on a phone over the LAN, run `npx next dev --experimental-https` or deploy a Vercel preview.
- The interactive grooming model uses the studio model photo. Hair/beard highlights are hand-placed, feathered overlays (approximate, not AI segmentation); hair colour is previewed with a colour blend.

## 7. Deployment (Vercel)

1. Import the repository in Vercel.
2. Set the three environment variables for Production and Preview.
3. Deploy, then set the Supabase Site URL and redirect URLs to the production domain.

`next.config.ts` allows `next/image` to optimise images from the Supabase Storage host derived from `NEXT_PUBLIC_SUPABASE_URL`.
