# Desain: Tambahan Wasit dan Fotografer

Tanggal: 10 Des 2026. Melanjutkan [2026-12-10-booking-futsal-design.md](2026-12-10-booking-futsal-design.md); semua aturan di sana tetap berlaku.

## 1. Maksud

Saat memesan lapangan, penyewa bisa menambahkan **wasit** dan/atau **fotografer** untuk jam yang sama. Keduanya opsional: booking tanpa tambahan tetap berjalan persis seperti sekarang.

Kenapa: Lapangin adalah projek portofolio yang dinilai dari seberapa nyata rasanya. Tambahan ini meniru layanan yang memang ada di lapangan futsal sungguhan, dan memperlihatkan kemampuan yang sama dengan inti produk: jadwal orang yang jujur, tidak bisa dipesan dua kali.

## 2. Keputusan pengguna

- **Penyedia:** staf lapangan, didaftarkan dan dikelola pengelola. Bukan marketplace pekerja lepas.
- **Ketersediaan dijaga database:** satu orang tidak bisa bertugas di dua booking yang jamnya beririsan, termasuk saat dua orang memesan bersamaan.
- **Penyewa memilih layanan, bukan orang:** cukup mencentang "Wasit" atau "Fotografer"; sistem menugaskan staf yang kosong.
- **Cara A:** daftar orang dengan penugasan otomatis (bukan sekadar jumlah kapasitas).

## 3. Tujuan, bukan tujuan, anti-tujuan

**Tujuan**
- Penyewa menambah wasit/fotografer dalam alur booking yang sama, tanpa langkah atau halaman baru.
- Penyewa tahu sebelum memesan apakah layanan itu masih tersedia di jam pilihannya.
- Pengelola melihat siapa bertugas di booking mana, dan mengelola staf serta tarif.
- Pemasukan tambahan ikut tercatat.

**Bukan tujuan**
- Akun login untuk wasit/fotografer, profil publik, foto staf, rating.
- Penyewa memilih orang tertentu, atau mengubah tambahan setelah booking dibuat.
- Tambahan tanpa sewa lapangan, atau tambahan untuk sebagian jam booking.
- Pengiriman hasil foto.

**Anti-tujuan** (gagal walau berjalan)
- Booking tanpa tambahan menjadi lebih lambat atau lebih rumit.
- Total yang dibayar berubah setelah booking dibuat, atau bergantung pada siapa yang kebetulan ditugaskan.
- Layar memperlihatkan tambahan "tersedia" padahal saat dipesan ditolak (kecuali kalah cepat dari orang lain, yang dijelaskan dengan pesan).

## 4. Aturan

1. Ada dua jenis layanan tetap: `wasit` dan `fotografer`. Masing-masing punya **tarif per jam** yang diatur pengelola (awal: wasit Rp50.000, fotografer Rp75.000) dan bisa dinonaktifkan (tidak ditawarkan sama sekali).
2. Satu booking bisa punya paling banyak satu wasit dan satu fotografer. Tambahan berlaku untuk seluruh jam booking (1–3 jam), dan **satu orang yang sama bertugas sepanjang booking**; tidak ada pergantian orang per jam (keputusan saya: satu pertandingan, satu wasit). Jadi sebuah layanan "tersedia" untuk jam terpilih hanya kalau ada satu staf yang kosong di semua jam itu.
3. **Tarif melekat pada layanan, bukan orang** (keputusan saya, disetujui bersama cara A): penyewa tidak memilih orang, jadi total tidak boleh bergantung pada siapa yang ditugaskan.
4. Biaya tambahan = tarif × jumlah jam, dihitung di server, disimpan per tambahan, dan ikut dalam `total_price` booking. Perubahan tarif kemudian tidak mengubah booking lama.
5. Saat booking dibuat, database memilih staf aktif dari jenis itu yang tidak punya tugas beririsan. Kalau tidak ada, **seluruh booking ditolak** (tidak ada booking setengah jadi) dengan pesan "Wasit sudah penuh di jam itu" atau "Fotografer sudah penuh di jam itu". Penyewa bisa mencoba lagi tanpa tambahan itu.
6. Tugas staf ikut status booking: menahan jadwal staf selama booking `menunggu_bayar` (belum lewat 15 menit) atau `lunas`, dan **otomatis dilepas** saat booking `kedaluwarsa` atau `batal`.
7. Staf yang dinonaktifkan tidak mendapat tugas baru. Tugas yang sudah ada tetap berlaku dan tetap tampil di dasbor (keputusan saya: membatalkan diam-diam akan membuat penyewa kehilangan layanan yang sudah dibayar).
8. Pengunjung tanpa login boleh melihat **berapa** staf yang kosong per jam, tapi tidak boleh melihat nama staf atau siapa memesan apa.
9. Penyewa melihat nama staf yang ditugaskan di detail booking miliknya ("Wasit: Budi").

## 5. Bentuk teknis (usulan)

- **Tabel `services`**: `kind` (enum `wasit`/`fotografer`, unik), `price_per_hour`, `is_active`.
- **Tabel `staff`**: `id`, `name`, `kind`, `is_active`.
- **Tabel `booking_staff`** (penugasan): `booking_id`, `staff_id`, `kind`, `price_per_hour` (salinan saat booking), `subtotal`, rentang waktu booking, dan penanda aktif. Constraint exclusion `btree_gist` pada (`staff_id`, rentang) hanya untuk baris aktif, sama seperti `no_overlap` lapangan. Unik (`booking_id`, `kind`).
- **Penanda aktif** dimatikan oleh trigger saat status booking berubah ke `batal`/`kedaluwarsa`, supaya semua jalur (kedaluwarsa otomatis, batal oleh penyewa, batal oleh pengelola) melepas staf tanpa diingat satu per satu.
- **`create_booking`** mendapat parameter tambahan berisi jenis layanan yang diminta (boleh kosong). Dalam satu transaksi: validasi seperti sekarang, `expire_stale_bookings()`, sisipkan booking, lalu untuk tiap layanan coba staf aktif satu per satu sampai penugasan berhasil (bentrokan exclusion berarti coba orang berikutnya); kalau semua bentrok, batalkan semuanya dengan pesan aturan 5. Total = harga lapangan + subtotal tambahan.
- **RPC baru untuk semua orang**: untuk satu tanggal WIB, per layanan: tarif, status aktif, dan **jam sibuk tiap staf aktif** dengan staf disamarkan (urutan 1, 2, …, tanpa nama atau ID). Jam sibuk dihitung dengan aturan aktif yang sama seperti `get_taken_slots`. Klien menyatakan layanan tersedia untuk jam terpilih bila ada satu staf yang tidak sibuk di semua jam itu (aturan 2). Hitungan "jumlah kosong per jam" saja tidak cukup, karena dua orang berbeda bisa kosong di jam yang berbeda.
- **RLS**: penyewa membaca penugasan booking miliknya (beserta nama staf); pengelola membaca dan mengelola semuanya; tidak ada tulis langsung dari klien ke `booking_staff`.
- **Pemasukan**: `revenue_summary` tetap menjumlah `total_price`; ditambah angka "dari tambahan" agar pengelola tahu porsinya.
- **Data demo**: `reset-demo` mengisi tarif, 2 wasit dan 1 fotografer, dan beberapa booking contoh dengan tambahan (termasuk hari ini).

## 6. Layar

Mode tetap Operate; dunia visual yang ada tidak berubah (palet Hijau Lapangan, Plus Jakarta Sans, sudut 14px, lime hanya untuk satu aksi utama).

**Jadwal lapangan (bilah bawah)** — inti fitur.
- Setelah jam dipilih, muncul dua pilihan ringkas di atas tombol "Booking sekarang": "Wasit +Rp50rb/jam" dan "Fotografer +Rp75rb/jam", berupa tombol toggle dengan tanda centang dan status `aria-pressed`.
- Ketersediaan dihitung untuk seluruh jam terpilih. Kalau habis di salah satu jamnya: nonaktif dengan teks "Penuh di jam ini" (bukan hanya warna).
- Total di bilah bawah berganti mengikuti pilihan, dengan rincian ringkas (lapangan + tambahan).
- Layanan yang dinonaktifkan pengelola tidak tampil. Kalau keduanya nonaktif, bilah bawah sama seperti sekarang.
- Mengganti jam yang dipilih mempertahankan centang yang masih tersedia, dan melepas yang jadi penuh (dengan teks penjelas).

**Detail booking**: rincian harga per baris (lapangan per jam, lalu "Wasit · 2 jam", "Fotografer · 2 jam") dan nama staf yang ditugaskan.

**Booking saya**: tanda kecil ikon + teks ("Wasit", "Fotografer") di baris booking yang punya tambahan.

**Dasbor pengelola**
- Baris booking menampilkan staf yang bertugas.
- Tab baru **Staf** di antara Lapangan dan Pemasukan: atur tarif dan aktif/nonaktif tiap layanan; tambah, ubah nama, dan aktif/nonaktifkan staf. Pola form dan toggle sama dengan halaman Lapangan.
- Pemasukan: angka "dari tambahan" di ringkasan bulan.

**Keadaan yang harus ada**: belum ada staf untuk suatu layanan (layanan tidak ditawarkan); semua staf penuh di jam itu; kalah cepat saat memesan (pesan aturan 5, centang dilepas, jadwal dimuat ulang); booking lama tanpa tambahan tampil seperti sekarang.

## 7. Bukti selesai

- Tes database: penugasan berhasil; penuh ditolak dan booking tidak tersimpan; dua pemesanan bersamaan untuk satu-satunya wasit, hanya satu berhasil; staf dilepas saat kedaluwarsa dan saat batal; total tidak berubah setelah tarif diubah; staf nonaktif tidak ditugaskan; pengunjung tidak bisa membaca nama staf.
- Tes unit untuk perhitungan total dan ketersediaan di sisi klien, termasuk kasus dua staf yang masing-masing kosong di jam berbeda (harus "penuh" untuk booking 2 jam).
- Dicek di browser pada 375px dan 1280px; pendeteksi impeccable bersih.

## 8. Diserahkan ke pembuat

Nama tabel dan kolom persis, bentuk parameter RPC, urutan pemilihan staf yang kosong, teks mikro selain yang ditulis di sini, dan susunan tab Staf.
