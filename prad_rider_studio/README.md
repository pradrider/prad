# Prad Rider Studio — Website Starter Siap Deploy

Website statis responsif berdasarkan Blueprint Prad Rider Studio v1.0.

## Jalankan di komputer
1. Ekstrak ZIP.
2. Buka folder ini di VS Code atau File Explorer.
3. Buka `index.html` menggunakan browser.

## Deploy ke Cloudflare Pages
1. Buat akun Cloudflare dan buka Workers & Pages.
2. Pilih **Create application** lalu **Pages**.
3. Pilih **Upload assets / Direct Upload** (nama menu dapat berubah).
4. Upload isi folder ini (bukan file ZIP bersarang jika dashboard meminta folder).
5. Selesaikan deployment dan gunakan URL `pages.dev` yang diberikan.
6. Domain pribadi dapat disambungkan setelah website diuji.

## Sebelum diumumkan ke publik
- Ganti contoh aplikasi Prad Study, Prad Tasks, dan Prad Tools dengan aplikasi yang benar-benar tersedia.
- Ganti `hello@pradriderstudio.com` di `index.html` dengan email kontak yang aktif.
- Tambahkan halaman kebijakan privasi jika aplikasi/website mengumpulkan data pengguna.
- Tambahkan halaman detail dan tautan unduhan APK yang sudah diuji.
- Periksa kembali seluruh teks, tautan, dan tampilan pada HP.

## Admin (Supabase)
1. Buka Supabase -> SQL Editor, jalankan isi `supabase_setup.sql` (ganti `EMAIL_ADMIN_KAMU`).
2. Pastikan user admin sudah dibuat di Authentication -> Users (Auto Confirm User dicentang).
3. `config.js` sudah berisi URL project dan anon key. Jangan pernah memasukkan service_role key.
4. Buka `/admin.html` setelah deploy, login, lalu kelola aplikasi.
5. Di Supabase: Authentication -> URL Configuration, isi Site URL dengan alamat `pages.dev` kamu.

## Katalog otomatis
Kartu di bagian Applications dimuat dari tabel `apps` Supabase. Tambah, ubah status, atau hapus aplikasi lewat `/admin.html`. Jika tabel kosong atau gagal dimuat, kartu contoh statis tetap tampil. Pastikan hak akses sudah diberikan:
`grant usage on schema public to anon, authenticated; grant select on public.apps to anon, authenticated;`

## Batas versi ini
Ini adalah website frontend statis. Belum ada database, autentikasi admin, upload APK, pencatatan download, atau pengelolaan konten dari dashboard. Fitur tersebut perlu dibangun terpisah (misalnya Supabase + Cloudflare R2) sebelum alur distribusi aplikasi dipakai produksi.

## Desain baru
Style halaman utama ada di `site.css` (admin tetap memakai `style.css` + `admin.css`). Logo ada di `assets/logo.png` dan `assets/logo-mark.png`. Isi `DONATE_URL` di `config.js` agar tombol Donasi membuka halaman donasi. Email, nomor, dan link sosial di bagian Kontak masih contoh dari desain: ganti di `index.html`.
