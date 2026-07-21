-- Public availability surface.
-- The customer-facing master calendar and per-bungalow calendars need to know
-- which date ranges are taken, but the bookings table holds guest PII
-- (name/email/phone) that anonymous visitors must NOT see, and its RLS only
-- allows admins to read it. This view exposes ONLY the non-sensitive columns
-- needed to render availability, restricted to the statuses that actually
-- hold dates. It runs with the view owner's privileges (security_invoker =
-- false) so it can read past the bookings RLS, while anon/authenticated get
-- SELECT on just these three columns.
create view public.availability
with (security_invoker = false) as
  select bungalow_id, date_range, status
  from public.bookings
  where status in ('pending_approval', 'confirmed');

grant select on public.availability to anon, authenticated;
