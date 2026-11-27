-- Jalankan di Supabase: SQL Editor -> New query -> Run
-- Ganti EMAIL_ADMIN_KAMU dengan email akun admin yang sudah dibuat di Authentication -> Users.

-- 1) Tabel admin + fungsi pengecekan
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
alter table public.admin_users enable row level security;

drop policy if exists "admin baca baris sendiri" on public.admin_users;
create policy "admin baca baris sendiri"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

insert into public.admin_users (user_id)
select id from auth.users where email = 'EMAIL_ADMIN_KAMU'
on conflict do nothing;

-- 2) Tabel aplikasi (publik boleh baca, hanya admin boleh ubah)
create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Tools',
  description text,
  status text not null default 'Coming Soon',
  download_url text,
  created_at timestamptz default now()
);
alter table public.apps enable row level security;

drop policy if exists "publik baca apps" on public.apps;
create policy "publik baca apps" on public.apps for select using (true);

drop policy if exists "admin tambah apps" on public.apps;
create policy "admin tambah apps" on public.apps for insert to authenticated with check (public.is_admin());

drop policy if exists "admin ubah apps" on public.apps;
create policy "admin ubah apps" on public.apps for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin hapus apps" on public.apps;
create policy "admin hapus apps" on public.apps for delete to authenticated using (public.is_admin());

-- 3) Tabel pembaruan aplikasi (menu Updates)
create table if not exists public.app_updates (
  id uuid primary key default gen_random_uuid(),
  app_name text not null,
  version text,
  notes text,
  created_at timestamptz default now()
);
alter table public.app_updates enable row level security;
drop policy if exists "publik baca updates" on public.app_updates;
create policy "publik baca updates" on public.app_updates for select using (true);
drop policy if exists "admin tambah updates" on public.app_updates;
create policy "admin tambah updates" on public.app_updates for insert to authenticated with check (public.is_admin());
drop policy if exists "admin ubah updates" on public.app_updates;
create policy "admin ubah updates" on public.app_updates for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin hapus updates" on public.app_updates;
create policy "admin hapus updates" on public.app_updates for delete to authenticated using (public.is_admin());

-- 4) Hak akses API
grant usage on schema public to anon, authenticated;
grant select on public.apps, public.app_updates to anon, authenticated;
grant insert, update, delete on public.apps, public.app_updates to authenticated;
notify pgrst, 'reload schema';
