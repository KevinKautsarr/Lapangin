# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router, TypeScript) + Tailwind CSS v4 + Supabase (Auth, PostgreSQL), di-deploy ke Vercel. Dipilih pengguna (opsi A).

## Users

- **Penyewa:** pemain futsal yang ingin memesan lapangan untuk main bareng teman, biasanya dari HP, sering di sore atau malam hari. Tugasnya: menemukan jam kosong, memesan, dan membayar dengan cepat.
- **Pengelola:** pemilik atau staf lapangan yang mengatur lapangan dan harga, memantau booking hari ini, dan melihat pemasukan.
- **Pengunjung:** orang yang belum login dan hanya melihat lapangan dan jadwal.

Lapangin adalah projek portofolio, tapi dirancang seolah produk sungguhan untuk penyewa dan pengelola. Penilai portofolio menilai dari seberapa nyata rasanya (keputusan pengguna, 10 Des 2026).

## Product Purpose

Web booking lapangan futsal satu lokasi: lihat jadwal kosong, pesan 1–3 jam, bayar (simulasi), dan kelola semuanya dari dasbor pengelola. Berhasil kalau orang bisa memesan tanpa dijelaskan, dan pesanan itu langsung muncul di dasbor pengelola.

## Positioning

Jadwal yang jujur: satu jam di satu lapangan tidak pernah bisa dipesan dua orang, dan yang terlihat kosong memang benar kosong.

## Operating Context

- Satu lokasi, 3 lapangan contoh, buka 08.00–23.00 WIB, slot 1 jam.
- Harga siang dan malam (mulai 17.00). Slot ditahan 15 menit sampai dibayar.
- Akun demo penyewa dan pengelola tersedia di halaman masuk.

## Capabilities and Constraints

- Tambahan opsional wasit dan fotografer: penyewa memilih layanannya, bukan orangnya; staf adalah staf lapangan yang dikelola pengelola.
- Pembayaran hanya simulasi. Tidak ada DP, notifikasi WhatsApp atau email, banyak cabang, promo, atau ulasan.
- Antarmuka berbahasa Indonesia, diutamakan untuk HP.
- Layanan versi gratis (Supabase, Vercel).

## Brand Commitments

- Nama: **Lapangin**.
- Palet "Hijau Lapangan" (dipilih pengguna): `#059669`, `#064E3B`, `#A3E635`, `#F8FAFC`, `#0F172A`.
- Huruf: Plus Jakarta Sans.

## Evidence on Hand

Tidak ada lapangan, foto, testimoni, atau pelanggan sungguhan. Jangan mengarang testimoni, jumlah pengguna, atau ulasan.

## Product Principles

1. Ketersediaan jadwal harus terlihat dalam sekali pandang.
2. Memesan dari HP harus selesai dalam beberapa ketukan.
3. Pengelola melihat hari ini lebih dulu.
4. Jujur soal simulasi: pembayaran palsu selalu diberi label.

## Accessibility & Inclusion

Status slot tidak boleh dibedakan hanya dengan warna. Target sentuh minimal 44px.
