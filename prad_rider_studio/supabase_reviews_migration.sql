-- Jalankan di Supabase: SQL Editor -> New query -> Run
-- 1) Komentar website langsung tampil; admin hanya bisa menyembunyikan (tidak bisa menghapus komentar).
-- 2) Rating dan ulasan per aplikasi (tabel app_reviews).
-- Aman dijalankan berulang kali.

-- ===== 1. Komentar langsung tampil =====
create or replace function public.feedback_auto_approve() returns trigger
language plpgsql as $$
begin
  new.approved := (new.type = 'comment');   -- komentar langsung tampil, request tetap privat
  return new;
end $$;
drop trigger if exists feedback_auto_approve on public.feedback;
create trigger feedback_auto_approve before insert on public.feedback
  for each row execute function public.feedback_auto_approve();

drop policy if exists "pengunjung kirim feedback" on public.feedback;
create policy "pengunjung kirim feedback" on public.feedback for insert to anon, authenticated with check (type in ('request','comment'));

-- Komentar lama yang masih menunggu ikut ditampilkan (admin bisa menyembunyikan satu per satu).
update public.feedback set approved = true where type = 'comment' and approved = false;

-- Admin tidak bisa menghapus komentar (hanya request).
drop policy if exists "admin hapus feedback" on public.feedback;
create policy "admin hapus feedback" on public.feedback for delete to authenticated using (public.is_admin() and type = 'request');

-- ===== 2. Rating & ulasan per aplikasi =====
create table if not exists public.app_reviews (
  id uuid primary key default gen_random_uuid(),
  app_name text not null check (char_length(app_name) between 1 and 120),
  rating smallint not null check (rating between 1 and 5),
  name text check (char_length(name) <= 80),
  message text check (char_length(message) <= 1500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists app_reviews_app_idx on public.app_reviews (app_name, created_at desc);
alter table public.app_reviews enable row level security;

drop policy if exists "publik baca ulasan" on public.app_reviews;
create policy "publik baca ulasan" on public.app_reviews for select to anon, authenticated using (hidden = false);
drop policy if exists "admin baca ulasan" on public.app_reviews;
create policy "admin baca ulasan" on public.app_reviews for select to authenticated using (public.is_admin());
drop policy if exists "pengunjung kirim ulasan" on public.app_reviews;
create policy "pengunjung kirim ulasan" on public.app_reviews for insert to anon, authenticated with check (hidden = false);
drop policy if exists "admin sembunyikan ulasan" on public.app_reviews;
create policy "admin sembunyikan ulasan" on public.app_reviews for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.app_reviews from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant insert (app_name, rating, name, message) on public.app_reviews to anon, authenticated;
grant select (id, app_name, rating, name, message, created_at) on public.app_reviews to anon;
grant select on public.app_reviews to authenticated;
grant update (hidden) on public.app_reviews to authenticated;   -- admin hanya boleh menyembunyikan

notify pgrst, 'reload schema';
