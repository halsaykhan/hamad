-- Table privileges for the PostgREST API roles.
-- RLS (enabled in 0001) decides WHICH rows each role may see, but Postgres
-- still requires base table privileges before RLS is even evaluated —
-- without these GRANTs the anon/authenticated roles get "permission denied"
-- regardless of policy. Declared explicitly so the schema is self-contained
-- and does not depend on Supabase's default-privilege bootstrapping.

-- Public, read-only access to listings (the 0001 policies further restrict
-- anon to rows where is_active = true).
grant select on public.bungalows to anon, authenticated;
grant select on public.bungalow_photos to anon, authenticated;

-- Admins sign in, so the authenticated role carries their requests. It needs
-- to manage listings/photos and read + decide on bookings; the 0001 policies
-- limit every one of these to users present in admin_profiles.
grant insert, update, delete on public.bungalows to authenticated;
grant insert, update, delete on public.bungalow_photos to authenticated;
grant select, update on public.bookings to authenticated;
grant select on public.admin_profiles to authenticated;

-- Note: all customer-facing booking writes (and price/availability checks)
-- go through server actions using the service-role key, which bypasses both
-- grants and RLS — so the anon role deliberately gets no access to bookings.
