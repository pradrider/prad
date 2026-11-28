-- Jalankan di Supabase: SQL Editor -> New query -> Run
-- Menambah kolom logo aplikasi. Logo disimpan di bucket "app-screenshots" yang sudah ada.
alter table public.apps add column if not exists icon_url text;
notify pgrst, 'reload schema';
