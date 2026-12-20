# Lapangin

**Coba langsung: [lapangin-futsal.vercel.app](https://lapangin-futsal.vercel.app)** — akun demo penyewa dan pengelola ada di halaman Masuk.

Web booking lapangan futsal: lihat jam kosong, pesan 1–3 jam, bayar (simulasi), dan kelola semuanya dari dasbor pengelola. Dibuat sebagai projek portofolio, dengan data contoh (bukan lapangan sungguhan).

## Fitur

**Pengunjung**: lihat lapangan, galeri fasilitas, harga siang/malam, dan jam kosong per tanggal tanpa login.

**Penyewa**
- Daftar dan masuk dengan email, lupa kata sandi lewat tautan email, ubah nama dan kata sandi di Profil
- Pilih 1–3 jam berurutan: ketuk jam mulai, lalu jam terakhir
- Tambahan opsional: wasit dan/atau fotografer per jam; sistem menugaskan staf yang kosong, nama petugas tampil di detail booking
- Slot ditahan 15 menit dengan hitung mundur; bayar (simulasi) atau batalkan
- Pindah jadwal booking lunas: satu kali, paling lambat 3 jam sebelum main, ke jam dengan harga yang sama
- Riwayat di "Booking saya"

**Pengelola**
- Booking per tanggal, beserta ringkasan pemasukan hari itu; bisa membatalkan
- Tambah dan ubah lapangan serta harga, aktif/nonaktifkan
- Kelola staf (wasit, fotografer) dan tarif per jam; tawarkan atau hentikan layanan
- Pemasukan per bulan, per tanggal main, termasuk bagian dari tambahan

**Aturan yang dijaga database**, bukan hanya tampilan:
- Satu jam di satu lapangan tidak bisa dipesan dua orang (exclusion constraint PostgreSQL)
- Buka 08.00–23.00 WIB, maksimal 14 hari ke depan, tidak bisa memesan jam yang sudah lewat
- Harga malam mulai 17.00, total dihitung di server dan tidak berubah meski harga diubah kemudian
- Satu staf tidak bisa bertugas di dua booking yang jamnya beririsan; staf dilepas saat booking batal atau kedaluwarsa
- Row Level Security: penyewa hanya melihat booking miliknya; pengunjung hanya melihat jam terisi

## Teknologi

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · Supabase (Auth + PostgreSQL) · Vitest

## Menjalankan di komputer sendiri

1. Pasang Node.js 20+ lalu `npm install`.
2. Buat projek di [supabase.com](https://supabase.com). Matikan **Authentication → Sign In / Providers → Email → Confirm email**.
3. Salin `.env.example` menjadi `.env.local` dan isi kunci dari **Project Settings → API Keys**. Isi juga `NEXT_PUBLIC_DEMO_PASSWORD` dengan kata sandi acak untuk akun demo.
4. Kirim skema database:
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push --remote
   ```
5. Supaya tautan lupa kata sandi berfungsi, tambahkan `http://localhost:3000/**` di **Authentication → URL Configuration → Redirect URLs** (dan alamat situsmu bila di-deploy).
6. Isi data contoh dan akun demo: `npm run reset-demo`
7. `npm run dev`, lalu buka http://localhost:3000

## Tes

```bash
npm test          # logika jam, harga, slot, format (tanpa database)
npm run test:db   # aturan booking dan keamanan, langsung ke Supabase
```

`test:db` membuat pengguna dan lapangan uji sementara lalu menghapusnya. Termasuk tes dua orang memesan jam yang sama secara bersamaan: hanya satu yang berhasil.

## Foto

Foto di `public/courts/` (lapangan A, B, C), `public/fasilitas/` (dibuat dengan AI), dan `assets/og-ball.jpg` (gambar pratinjau link) adalah foto ilustrasi, bukan lapangan sungguhan. Lapangan yang ditambah pengelola tampil tanpa foto. Pemetaan foto ke lapangan ada di `src/lib/court-photos.ts`.

## Data demo

Akun demo penyewa dan pengelola ada di halaman **Masuk**. Data demo juga berisi 2 wasit dan 1 fotografer. Karena siapa saja bisa memakainya, kembalikan datanya kapan saja dengan `npm run reset-demo`.

## Deploy ke Vercel

1. Import repo ini di [vercel.com](https://vercel.com).
2. Isi Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_DEMO_PENYEWA_EMAIL`, `NEXT_PUBLIC_DEMO_PENGELOLA_EMAIL`, `NEXT_PUBLIC_DEMO_PASSWORD`. `SUPABASE_SERVICE_ROLE_KEY` **tidak perlu** di Vercel; kunci itu hanya untuk skrip dan tes di komputer sendiri.
3. Deploy.

Catatan: database Supabase versi gratis dijeda setelah lama tidak dipakai. Buka dasbor Supabase dan aktifkan lagi sebelum membagikan link.

## Lisensi

Kode di repo ini memakai lisensi [MIT](LICENSE). Lisensi itu tidak berlaku untuk foto di `public/courts/` dan `assets/og-ball.jpg`. Font Plus Jakarta Sans di `assets/` memakai lisensinya sendiri (SIL Open Font License, lihat `assets/PlusJakartaSans-OFL.txt`).
