# Bungalow Bookings

A booking app for a small set of private bungalows: a public gallery + master
availability calendar + guest booking flow with Stripe payment, and an admin
dashboard to manage listings and approve/reject bookings. Installable as a
PWA on iPhone and Android (Add to Home Screen).

## Stack

Next.js (App Router) · Tailwind CSS · Supabase (Postgres + Auth + Storage) ·
Stripe (manual-capture PaymentIntents).

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run the migrations in order:
   - `supabase/migrations/0001_init.sql` — schema, including the exclusion
     constraint that prevents double-booking at the database level.
   - `supabase/migrations/0002_storage.sql` — public storage bucket + photo
     upload policies.
   - `supabase/migrations/0003_seed.sql` — optional sample bungalows for
     local testing.
   - `supabase/migrations/0004_availability_view.sql` — the public
     `availability` view (exposes date ranges without guest PII).
   - `supabase/migrations/0005_grants.sql` — table privileges for the API
     roles (required in addition to the RLS policies).
3. Create your first admin user: **Authentication → Users → Add user**
   (email + password). Copy the generated user's UUID, then run in the SQL
   editor:
   ```sql
   insert into admin_profiles (id, full_name) values ('<user-uuid>', 'Your Name');
   ```
4. Copy **Project Settings → API** values into `.env.local` (see
   `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`.

> **Local alternative:** with the [Supabase CLI](https://supabase.com/docs/guides/cli)
> and Docker installed, `supabase start` spins up the whole stack locally and
> applies every migration in `supabase/migrations/` automatically (config is
> in `supabase/config.toml`). It prints the local API URL, anon key, and
> service-role key to drop into `.env.local`.

## 2. Set up Stripe

1. Grab your **test mode** keys from the Stripe dashboard →
   `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`.
2. For local development, forward webhooks with the Stripe CLI:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET`.
3. In production, create a webhook endpoint in the Stripe dashboard pointing
   at `https://your-domain/api/stripe/webhook`, listening for
   `payment_intent.amount_capturable_updated` and
   `payment_intent.payment_failed`, and use its signing secret.

## 3. Run locally

```bash
cp .env.example .env.local   # then fill in the values above
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the customer site,
and [http://localhost:3000/admin/login](http://localhost:3000/admin/login)
to sign in with the admin user created above.

## How booking + payment works

1. Guest picks dates and submits guest details → a `pending_payment` booking
   row is created and a Stripe PaymentIntent is authorized (not charged).
2. Once Stripe confirms the authorization (via webhook), the booking moves to
   `pending_approval` — this is the point its dates become protected by a
   database exclusion constraint, so no other booking can overlap them.
3. Admin approves → the payment is **captured** (guest is charged) and the
   booking becomes `confirmed`. Admin rejects → the authorization is
   **cancelled** (guest is never charged) and the dates free up immediately.
4. A cron endpoint (`/api/cron/expire-pending`, see `vercel.json`) sweeps up
   abandoned `pending_payment` bookings older than 30 minutes. Set
   `CRON_SECRET` and, outside Vercel, call this endpoint on a schedule
   yourself with `Authorization: Bearer <CRON_SECRET>`.

## Installing as an app (PWA)

- **Android (Chrome)**: visit the deployed site — Chrome shows an "Install
  app" prompt automatically (or use the in-app "Install" banner).
- **iPhone (Safari)**: open the site in Safari, tap **Share → Add to Home
  Screen**. iOS has no automatic install prompt, so the app shows an
  instructional banner for this.

Lighthouse's PWA audit is a good quick check, but installability should also
be verified on a real device — see the plan/build notes for details.

## Deploying

Deploy to [Vercel](https://vercel.com/new), add the environment variables
from `.env.example` in the project settings, and Vercel will pick up the
cron schedule from `vercel.json` automatically (it sets the
`Authorization: Bearer $CRON_SECRET` header for you as long as `CRON_SECRET`
is set as an env var).
