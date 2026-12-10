---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/lapangan/[id]/page.tsx"]
---

# Lapangin — beranda dan jadwal lapangan

Scope: `/` (beranda) dan `/lapangan/[id]` (jadwal). Mode: Operate (penyewa menemukan jam kosong dan memesan), dengan sentuhan Persuade di beranda.
Audiens: pemain futsal di HP, sore/malam. Tugas: temukan jam kosong, pesan 1–3 jam, bayar.
Konten: 3 lapangan contoh, jadwal nyata dari database; tidak ada testimoni atau angka karangan.

## Direction contract

THESIS: Papan jadwal adalah produknya. Setiap layar dibuka dengan jam kosong yang bisa disentuh, bukan hero pemasaran atau grid kartu lapangan generik.

OWN-WORLD: Latar #F8FAFC, pita hijau tua #064E3B di atas seperti tepi lapangan, garis lapangan putih tipis (garis tengah + lingkaran tengah) sebagai satu-satunya ornamen. Slot = ubin tebal dengan jam bernumeral tabular; kosong hijau muda, dipilih hijau utama, terisi abu dicoret dengan label teks. Lime hanya untuk satu aksi utama. Sudut 14px, garis 1px #E2E8F0, tanpa bayangan dekoratif.

STORY: Pemain melihat setiap lapangan beserta jam kosong berikutnya hari ini, mengetuk jam, melihat papan hari itu dengan jam terpilih, memperpanjang sampai 3 jam, melihat total, memesan, lalu membayar sebelum hitung mundur habis.

FIRST VIEWPORT: Mobile 375px: pita hijau tua setinggi ~180px berisi wordmark "Lapangin", judul "Mau main jam berapa?" dan tanggal hari ini; di bawahnya langsung baris lapangan (nama, jenis lantai, harga mulai) masing-masing dengan strip ubin jam kosong hari ini yang bisa digeser. Aksi utama: mengetuk ubin jam membuka jadwal lapangan itu dengan jam tersebut terpilih.

FORM: Papan jadwal berbaris (posisi 1 dari daftar). Interaksi khas: ketuk ubin mulai, ketuk ubin berikutnya untuk memperpanjang; pilihan menyatu jadi satu batang dan total di bilah bawah berganti dengan transisi ease-out. seed: none (pinned) — "palet Hijau Lapangan", "Plus Jakarta Sans", "diutamakan tampilan HP".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
