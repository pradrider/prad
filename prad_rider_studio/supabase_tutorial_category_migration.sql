-- Jalankan di Supabase: SQL Editor -> New query -> Run
-- Menambahkan kolom kategori pada tabel tutorials (Tutorial, Panduan, FAQ, Video).
-- Aman dijalankan berulang kali. Data lama tidak berubah (otomatis berkategori "Tutorial").

alter table public.tutorials add column if not exists category text not null default 'Tutorial';

alter table public.tutorials drop constraint if exists tutorials_category_check;
alter table public.tutorials add constraint tutorials_category_check
  check (category in ('Tutorial','Panduan','FAQ','Video'));

notify pgrst, 'reload schema';
