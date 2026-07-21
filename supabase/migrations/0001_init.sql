-- Bungalow booking schema.
-- Core correctness guarantee: no two bookings that are actually holding a
-- bungalow's dates (pending_approval or confirmed) may have overlapping
-- date ranges. This is enforced by Postgres itself via a partial exclusion
-- constraint below, so it holds even under concurrent booking attempts.

create extension if not exists "btree_gist";
create extension if not exists "pgcrypto";

-- Thin marker table: which auth.users are admins. Customers never get accounts.
create table admin_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table bungalows (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  amenities text[] not null default '{}',
  capacity int not null check (capacity > 0),
  price_per_night numeric(10, 2) not null check (price_per_night >= 0),
  location text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table bungalow_photos (
  id uuid primary key default gen_random_uuid(),
  bungalow_id uuid not null references bungalows (id) on delete cascade,
  storage_path text not null,
  sort_order int not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);

create type booking_status as enum (
  'pending_payment',
  'pending_approval',
  'confirmed',
  'rejected',
  'cancelled',
  'refunded'
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  bungalow_id uuid not null references bungalows (id),
  guest_name text not null,
  guest_email text not null,
  guest_phone text not null,
  date_range daterange not null,
  nights int generated always as (upper(date_range) - lower(date_range)) stored,
  total_amount numeric(10, 2) not null,
  status booking_status not null default 'pending_payment',
  stripe_payment_intent_id text unique,
  admin_note text,
  decided_by uuid references admin_profiles (id),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint date_range_valid check (lower(date_range) < upper(date_range))
);

-- The core double-booking guard. Only rows that are actually holding dates
-- (pending_approval, confirmed) participate, so rejected/cancelled/refunded
-- bookings free their range automatically with no cleanup step, and an
-- abandoned pending_payment checkout never permanently squats a date range.
alter table bookings
  add constraint no_overlapping_active_bookings
  exclude using gist (
    bungalow_id with =,
    date_range with &&
  )
  where (status in ('pending_approval', 'confirmed'));

create index bookings_bungalow_status_idx on bookings (bungalow_id, status);
create index bookings_status_range_idx on bookings (status, date_range);
create index bungalow_photos_bungalow_idx on bungalow_photos (bungalow_id, sort_order);

-- Keep updated_at current.
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger bungalows_set_updated_at
  before update on bungalows
  for each row execute function set_updated_at();

create trigger bookings_set_updated_at
  before update on bookings
  for each row execute function set_updated_at();

-- Admin check helper. Runs as SECURITY DEFINER so RLS policies can test
-- "is the caller an admin?" without the caller's role needing SELECT on
-- admin_profiles — referencing admin_profiles directly from a policy would
-- raise "permission denied" for the anon role (and risks recursive policy
-- evaluation on admin_profiles itself).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from admin_profiles where id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- Row Level Security.
alter table bungalows enable row level security;
alter table bungalow_photos enable row level security;
alter table bookings enable row level security;
alter table admin_profiles enable row level security;

create policy "public can read active bungalows"
  on bungalows for select
  using (is_active = true);

create policy "admins can read all bungalows"
  on bungalows for select
  using (public.is_admin());

create policy "admins can write bungalows"
  on bungalows for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "public can read photos of active bungalows"
  on bungalow_photos for select
  using (
    exists (
      select 1 from bungalows
      where bungalows.id = bungalow_photos.bungalow_id
        and bungalows.is_active = true
    )
  );

create policy "admins can write photos"
  on bungalow_photos for all
  using (public.is_admin())
  with check (public.is_admin());

-- Bookings are never read/written directly by anonymous clients — all
-- customer-facing writes go through server actions using the service-role
-- key (which bypasses RLS), since price + availability must be computed and
-- verified server-side, not trusted from the browser. Admins may read/update
-- via their authenticated session.
create policy "admins can read bookings"
  on bookings for select
  using (public.is_admin());

create policy "admins can update bookings"
  on bookings for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "admins can read own profile"
  on admin_profiles for select
  using (id = auth.uid());
