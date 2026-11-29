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


## Detail aplikasi, fitur, dan galeri screenshot (v4)
Fitur baru di dashboard `/admin.html`:
- Deskripsi singkat untuk kartu katalog.
- Deskripsi lengkap beberapa paragraf.
- Daftar fitur (satu fitur per baris).
- Versi, ukuran file, persyaratan perangkat, dan tanggal rilis.
- Upload beberapa screenshot JPG/PNG/WebP (maks. 5 MB per gambar).
- Halaman detail pada katalog dengan galeri screenshot dan tombol download.

### Aktivasi database dan Storage
1. Buka Supabase -> SQL Editor.
2. Pastikan `supabase_setup.sql` lama sudah pernah dijalankan.
3. Jalankan seluruh isi file `supabase_detail_migration.sql` satu kali. File ini menambah kolom ke tabel `apps`, membuat bucket publik `app-screenshots`, dan aturan akses upload admin.
4. Deploy ulang seluruh isi folder website versi ini ke hosting.
5. Login ke `/admin.html`, tambah/edit aplikasi, isi deskripsi lengkap dan fitur, lalu pilih beberapa screenshot.
6. Simpan. Gambar tampil di halaman Detail aplikasi pada katalog.

Catatan:
- Bucket screenshot dibuat public agar gambar dapat dilihat pengunjung website. Hanya akun yang lolos pemeriksaan `is_admin()` yang dapat upload, mengubah, atau menghapus objek melalui kebijakan Storage.
- Screenshot baru saat edit akan ditambahkan ke screenshot yang sudah tersimpan.
- Menghapus data aplikasi dari dashboard belum otomatis menghapus file gambar dari Storage; file yang tidak dipakai dapat dibersihkan manual dari Storage.
- Ukuran maksimal gambar adalah 5 MB per file. Sebaiknya gunakan gambar yang sudah dikompres agar halaman tetap cepat.

## Menu Tutorial
Jalankan `supabase_tutorial_migration.sql` sekali di Supabase SQL Editor. Setelah itu tutorial (PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP, gambar, atau tautan) diunggah dari `/admin.html` bagian Tutorial dan tampil di menu Tutorial pada website.

## Logo aplikasi
Jalankan `supabase_icon_migration.sql` sekali. Logo diunggah dari `/admin.html` (kolom Logo aplikasi), tampil utuh (tidak dipotong) di kanvas persegi 256 px dan tampil di kartu serta halaman Detail. Tanpa logo, tampil huruf pertama nama aplikasi.

## Cache
File CSS/JS dipanggil dengan `?v=100` agar browser dan CDN memuat versi terbaru. Setiap kali mengubah file ini, ganti angka `v` di `index.html` dan `admin.html`.

## Isi tutorial tampil di halaman
PDF (pdf.js), Word .docx (mammoth), TXT, dan gambar ditampilkan langsung di menu Tutorial. Library ada di folder `vendor/` (jangan dihapus). 3 halaman PDF pertama tampil dulu, sisanya lewat tombol "Tampilkan semua halaman".

## Deskripsi panjang
Semua kolom deskripsi di admin menerima sampai 30.000 karakter (sekitar 4.000 kata) dengan penghitung kata. Di website, deskripsi tutorial dan catatan pembaruan yang panjang dipotong 6 baris dengan tombol "Selengkapnya". Tidak perlu mengubah database.

## Tutorial tanpa file
Tutorial cukup berisi judul dan minimal salah satu: deskripsi, file, atau tautan. Tutorial yang hanya berisi deskripsi tampil sebagai artikel teks penuh (badge TEKS).

## Request & komentar
Jalankan `supabase_feedback_migration.sql` sekali. Pengunjung mengirim request aplikasi (hanya admin yang melihat) dan komentar (tampil setelah disetujui) dari bagian Request & Komentar di website. Kelola semuanya di `/admin.html`.
