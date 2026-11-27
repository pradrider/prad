-- Jalankan SETELAH supabase_setup.sql yang lama.
-- Menambahkan data detail aplikasi dan tempat penyimpanan screenshot.

alter table public.apps
  add column if not exists long_description text,
  add column if not exists features text[] not null default '{}',
  add column if not exists version text,
  add column if not exists file_size text,
  add column if not exists requirements text,
  add column if not exists release_date date,
  add column if not exists screenshots text[] not null default '{}';

-- Bucket publik agar gambar screenshot dapat ditampilkan di halaman website.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('app-screenshots', 'app-screenshots', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- Pengunjung boleh melihat screenshot; hanya admin yang boleh mengunggah/mengubah/menghapus.
drop policy if exists "Publik melihat screenshot aplikasi" on storage.objects;
create policy "Publik melihat screenshot aplikasi"
on storage.objects for select
to public
using (bucket_id = 'app-screenshots');

drop policy if exists "Admin upload screenshot aplikasi" on storage.objects;
create policy "Admin upload screenshot aplikasi"
on storage.objects for insert
to authenticated
with check (bucket_id = 'app-screenshots' and public.is_admin());

drop policy if exists "Admin mengubah screenshot aplikasi" on storage.objects;
create policy "Admin mengubah screenshot aplikasi"
on storage.objects for update
to authenticated
using (bucket_id = 'app-screenshots' and public.is_admin())
with check (bucket_id = 'app-screenshots' and public.is_admin());

drop policy if exists "Admin menghapus screenshot aplikasi" on storage.objects;
create policy "Admin menghapus screenshot aplikasi"
on storage.objects for delete
to authenticated
using (bucket_id = 'app-screenshots' and public.is_admin());

notify pgrst, 'reload schema';
