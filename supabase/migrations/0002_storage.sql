-- Public bucket for bungalow photos.
insert into storage.buckets (id, name, public)
values ('bungalow-photos', 'bungalow-photos', true)
on conflict (id) do nothing;

create policy "public can view bungalow photos"
  on storage.objects for select
  using (bucket_id = 'bungalow-photos');

create policy "admins can upload bungalow photos"
  on storage.objects for insert
  with check (
    bucket_id = 'bungalow-photos'
    and exists (select 1 from admin_profiles where id = auth.uid())
  );

create policy "admins can delete bungalow photos"
  on storage.objects for delete
  using (
    bucket_id = 'bungalow-photos'
    and exists (select 1 from admin_profiles where id = auth.uid())
  );
