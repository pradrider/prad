-- Jalankan di Supabase: SQL Editor -> New query -> Run
-- Menambahkan menu Tutorial (tabel + tempat penyimpanan file PDF, Word, dan lainnya).

create table if not exists public.tutorials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  app_name text,
  file_path text,
  file_url text,
  file_name text,
  file_ext text,
  file_size bigint,
  link_url text,
  created_at timestamptz default now()
);
alter table public.tutorials enable row level security;

drop policy if exists "publik baca tutorials" on public.tutorials;
create policy "publik baca tutorials" on public.tutorials for select using (true);
drop policy if exists "admin tambah tutorials" on public.tutorials;
create policy "admin tambah tutorials" on public.tutorials for insert to authenticated with check (public.is_admin());
drop policy if exists "admin ubah tutorials" on public.tutorials;
create policy "admin ubah tutorials" on public.tutorials for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin hapus tutorials" on public.tutorials;
create policy "admin hapus tutorials" on public.tutorials for delete to authenticated using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.tutorials to anon, authenticated;
grant insert, update, delete on public.tutorials to authenticated;

-- Bucket publik (maks. 25 MB per file). Jenis file dibatasi ke dokumen dan gambar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tutorials', 'tutorials', true, 26214400, array[
  'application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain','text/csv','application/zip','image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 26214400, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "publik baca file tutorial" on storage.objects;
create policy "publik baca file tutorial" on storage.objects for select using (bucket_id = 'tutorials');
drop policy if exists "admin upload file tutorial" on storage.objects;
create policy "admin upload file tutorial" on storage.objects for insert to authenticated with check (bucket_id = 'tutorials' and public.is_admin());
drop policy if exists "admin ubah file tutorial" on storage.objects;
create policy "admin ubah file tutorial" on storage.objects for update to authenticated using (bucket_id = 'tutorials' and public.is_admin()) with check (bucket_id = 'tutorials' and public.is_admin());
drop policy if exists "admin hapus file tutorial" on storage.objects;
create policy "admin hapus file tutorial" on storage.objects for delete to authenticated using (bucket_id = 'tutorials' and public.is_admin());

notify pgrst, 'reload schema';
