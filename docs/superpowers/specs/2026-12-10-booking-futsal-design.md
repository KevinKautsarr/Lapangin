# Rencana: Lapangin, Web Booking Lapangan Futsal

Tanggal: 10 Desember 2026
Status: **disetujui** (10 Desember 2026)

Tanda **(usulan)** artinya keputusan dari Claude, disetujui bersama seluruh dokumen ini.

## 1. Tujuan

Projek portofolio: web booking lapangan futsal yang bisa langsung dibuka dan dicoba lewat link. Belum ada lapangan sungguhan, jadi memakai data contoh.

**Berhasil kalau** orang yang membuka link bisa, tanpa dijelaskan, melihat jadwal, memesan jam, membayar (simulasi), lalu melihat pesanan itu muncul di dasbor pengelola. **(usulan)**

**Gagal kalau** satu jam di satu lapangan bisa dipesan dua orang, tampilannya berantakan di HP, atau pengunjung portofolio harus daftar dulu hanya untuk melihat-lihat. **(usulan)**

## 2. Pengguna dan fitur versi pertama (usulan)

**Pengunjung (belum login)**
- Melihat daftar lapangan, harga, dan jadwal kosong per tanggal

**Penyewa**
- Daftar dan login dengan email dan kata sandi
- Memilih lapangan, tanggal, dan jam, lalu booking
- Membayar lewat tombol "Bayar (simulasi)"
- Melihat riwayat booking dan membatalkan yang belum dibayar

**Pengelola**
- Menambah, mengubah, dan menonaktifkan lapangan serta harganya
- Melihat semua booking per tanggal dan membatalkannya
- Melihat total pemasukan per hari dan per bulan

## 3. Aturan booking (usulan)

- Satu lokasi, 3 lapangan contoh
- Buka 08.00–23.00 WIB, per slot 1 jam
- 1–3 jam berurutan per booking, paling jauh 14 hari ke depan
- Jam yang sudah lewat tidak bisa dipesan
- Tiap lapangan punya harga siang dan harga malam (mulai 17.00)
- Setelah dipesan, slot ditahan 15 menit. Kalau tidak dibayar, status jadi "kedaluwarsa" dan slot terbuka lagi
- Status booking: menunggu bayar → lunas, atau batal / kedaluwarsa
- Pembayaran simulasi langsung membuat status lunas, tanpa konfirmasi pengelola

## 4. Halaman (usulan)

1. Beranda: daftar lapangan
2. Jadwal lapangan: pilih tanggal dan jam
3. Konfirmasi dan bayar
4. Booking saya
5. Masuk / daftar
6. Dasbor pengelola: booking, lapangan, pemasukan

## 5. Tidak dikerjakan di versi pertama (usulan)

Pembayaran sungguhan, DP, notifikasi WhatsApp atau email, banyak cabang, promo, ulasan, aplikasi HP.

## 6. Batasan

- Memakai layanan versi gratis
- Database Supabase gratis dijeda kalau lama tidak dipakai, jadi cek dulu sebelum link dikirim ke orang
- Bahasa antarmuka Indonesia, diutamakan tampilan HP **(usulan)**

## 7. Pilihan teknologi

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Next.js + Supabase** (dipilih) | satu bahasa, login dan database tersedia, mudah di-online-kan lewat Vercel | perlu belajar React; database gratis bisa dijeda |
| B. Laravel + MySQL | populer di Indonesia, struktur rapi | meng-online-kan gratis lebih repot |
| C. HTML/CSS/JS + Firebase | paling mudah dipahami | terkesan sederhana, kode cepat berantakan |

A dipilih karena portofolio paling berguna kalau mudah dibuka lewat link.

## 8. Catatan teknis (usulan)

- TypeScript dan Tailwind CSS
- Bentrok jadwal dicegah di database (bukan hanya di tampilan), dengan constraint pada booking yang berstatus menunggu bayar atau lunas
- Booking lama yang lewat 15 menit ditandai kedaluwarsa sebelum slot dicek atau dipesan
- Harga dan total dihitung di server
- Row Level Security: penyewa hanya melihat booking miliknya; pengunjung hanya melihat jam terisi, tanpa data pemesan
- Akun demo penyewa dan pengelola ditampilkan di halaman masuk, supaya penilai portofolio bisa mencoba
- Karena akun demo bisa dipakai siapa saja, sediakan skrip untuk mengembalikan data contoh
- Uji wajib: dua booking bersamaan pada slot yang sama, hanya satu yang berhasil

## 9. Nama dan desain

**Nama:** Lapangin (dipilih)

**Palet "Hijau Lapangan"** (dipilih)

| Warna | Kode | Dipakai untuk |
|---|---|---|
| Hijau utama | `#059669` | tombol, slot dipilih, tautan |
| Hijau tua | `#064E3B` | judul, header |
| Lime | `#A3E635` | satu tombol terpenting per halaman, misalnya "Booking sekarang" (teks di atasnya `#1A2E05`) |
| Putih keabuan | `#F8FAFC` | latar halaman |
| Hitam kebiruan | `#0F172A` | teks utama |

**Warna status slot:** kosong hijau muda (`#D1FAE5`), dipilih hijau utama, terisi abu-abu dicoret, menunggu bayar kuning.

**Huruf:** Plus Jakarta Sans **(usulan)**

**Gaya:** modern, bersih, banyak ruang kosong, sudut membulat, dan rapi di HP **(usulan)**

## 10. Diserahkan ke pembuat

Detail tata letak tiap halaman, ikon, struktur folder, dan rancangan tabel.
