-- Jalankan di Supabase: SQL Editor -> New query -> Run
-- Request aplikasi dan komentar dari pengunjung website.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('request', 'comment')),
  name text check (char_length(name) <= 80),
  contact text check (char_length(contact) <= 120),
  subject text check (char_length(subject) <= 120),
  message text not null check (char_length(message) between 5 and 3000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;

-- Pengunjung hanya boleh MENGIRIM (tidak bisa mengatur approved) dan hanya MEMBACA komentar yang sudah disetujui.
drop policy if exists "pengunjung kirim feedback" on public.feedback;
create policy "pengunjung kirim feedback" on public.feedback for insert to anon, authenticated with check (approved = false);
drop policy if exists "publik baca komentar disetujui" on public.feedback;
create policy "publik baca komentar disetujui" on public.feedback for select to anon, authenticated using (type = 'comment' and approved = true);
drop policy if exists "admin baca feedback" on public.feedback;
create policy "admin baca feedback" on public.feedback for select to authenticated using (public.is_admin());
drop policy if exists "admin ubah feedback" on public.feedback;
create policy "admin ubah feedback" on public.feedback for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin hapus feedback" on public.feedback;
create policy "admin hapus feedback" on public.feedback for delete to authenticated using (public.is_admin());

-- Hak akses per kolom: pengunjung tidak bisa membaca kontak/email dan tidak bisa mengisi approved.
revoke all on public.feedback from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant insert (type, name, contact, subject, message) on public.feedback to anon, authenticated;
grant select (id, type, name, subject, message, created_at) on public.feedback to anon;
grant select, update, delete on public.feedback to authenticated;

notify pgrst, 'reload schema';
