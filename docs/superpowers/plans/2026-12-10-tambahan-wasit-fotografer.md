# Tambahan Wasit dan Fotografer — Rencana Kerja

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Penyewa bisa menambah wasit dan/atau fotografer saat booking; database menugaskan staf yang kosong dan menjaga jadwal staf seperti jadwal lapangan.

**Architecture:** Tiga tabel baru (`services`, `staff`, `booking_staff`) dengan exclusion constraint per staf, trigger yang melepas tugas saat booking batal/kedaluwarsa, `create_booking` yang menerima daftar layanan, dan RPC publik jadwal staf tanpa nama. Klien menghitung ketersediaan dengan fungsi murni yang dites unit.

**Tech Stack:** Next.js 16.5 (App Router, Cache Components, `proxy.ts`), Tailwind v4, Supabase (Postgres + RLS + RPC), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-tambahan-wasit-fotografer-design.md` (melanjutkan `docs/superpowers/specs/2026-12-10-booking-futsal-design.md`).

## Global Constraints

- Semua aturan spec induk tetap berlaku: buka 08.00–23.00 WIB, 1–3 jam, maksimal 14 hari, hold 15 menit, maksimal 3 booking menunggu bayar per akun, pesan error berbahasa Indonesia dengan errcode `P0001`.
- Jenis layanan tetap: `wasit`, `fotografer`. Tarif awal: wasit 50000, fotografer 75000 (rupiah per jam).
- Satu orang bertugas sepanjang booking; maksimal satu per jenis per booking.
- Pesan penuh persis: `Wasit sudah penuh di jam itu` / `Fotografer sudah penuh di jam itu`. Layanan nonaktif: `Layanan itu sedang tidak tersedia`.
- Klien tidak pernah menulis langsung ke `booking_staff`; pengunjung tidak pernah melihat nama atau ID staf.
- Dunia visual tetap (palet Hijau Lapangan, Plus Jakarta Sans, sudut 14px, `primary-ink` untuk teks/latar bertulis hijau, lime hanya satu aksi utama). Target sentuh ≥44px; status tidak dibedakan hanya dengan warna.
- Migrasi dikirim pengguna (`npx supabase db push --remote`); Claude tidak menjalankannya. Commit per tahap tanpa baris co-author; push hanya bila pengguna meminta.
- Sebelum menulis kode Next.js, baca panduan terkait di `node_modules/next/dist/docs/`.

## Review Focus

1. Dua staf yang masing-masing kosong di jam berbeda → layanan harus "penuh" untuk booking 2 jam, di klien dan di database.
2. Hold kedaluwarsa yang belum ditandai masih memegang staf → booking baru harus tetap dapat staf itu (`expire_stale_bookings()` dipanggil sebelum penugasan).
3. Layanan dinonaktifkan pengelola saat penyewa membuka halaman → booking dengan layanan itu ditolak dengan pesan jelas, bukan error umum.
4. Tarif diubah setelah booking → total dan rincian lama tidak berubah; detail booking tetap menampilkan rincian per jam lapangan dengan benar (total kini termasuk tambahan).
5. Pengelola membatalkan booking lunas → staf langsung bisa dipesan orang lain di jam itu.

---

### Task 1: Skema, RPC, dan tes database

**Files:**
- Create: `supabase/migrations/20261210000300_addons.sql`
- Create: `tests/db/addons.test.ts`
- Modify: `tests/db/helpers.ts` (helper staf, tanggal jauh, cleanup staf)

**Interfaces:**
- Produces (SQL):
  - enum `public.service_kind` (`'wasit'`, `'fotografer'`)
  - `public.services(kind service_kind primary key, price_per_hour integer not null check (> 0), is_active boolean not null default true)`, diisi dua baris tarif awal.
  - `public.staff(id uuid pk, name text not null check (length between 1 and 60), kind service_kind not null, is_active boolean not null default true, created_at)`
  - `public.booking_staff(booking_id uuid fk on delete cascade, kind service_kind, staff_id uuid fk on delete restrict, price_per_hour integer, subtotal integer, start_at timestamptz, end_at timestamptz, active boolean not null default true, primary key (booking_id, kind))` dengan `exclude using gist (staff_id with =, tstzrange(start_at, end_at, '[)') with &&) where (active)`.
  - Trigger `after update of status on bookings`: bila status baru `batal`/`kedaluwarsa`, `update booking_staff set active = false where booking_id = new.id`.
  - `public.create_booking(p_court_id uuid, p_start_at timestamptz, p_hours integer, p_services service_kind[] default '{}')` — drop versi 3 parameter dulu. Mempertahankan semua cek versi `protect_demo` (termasuk batas 3 menunggu bayar), lalu per layanan unik: cek `services.is_active` (else pesan layanan nonaktif), coba staf aktif jenis itu urut `created_at` dalam blok `begin … exception when exclusion_violation` sampai berhasil; gagal semua → raise pesan penuh (seluruh transaksi batal). `total_price` = harga lapangan + Σ subtotal. Grant hanya `authenticated`, `service_role`.
  - `public.get_staff_schedule(p_date date) returns table (kind service_kind, price_per_hour integer, slot integer, busy_hours integer[])` — satu baris per staf aktif dari layanan aktif; `slot` = urutan 1..n per jenis (bukan ID); `busy_hours` = jam WIB yang tertutup tugas aktif yang bookingnya `lunas` atau `menunggu_bayar` dengan `expires_at > now()`. Layanan aktif tanpa staf aktif tidak menghasilkan baris. Grant `anon`, `authenticated`.
  - RLS: `services` dan `staff` dibaca `authenticated` (staff: hanya pengelola semua kolom; penyewa membaca nama lewat join penugasan miliknya — pakai policy select staff untuk `is_pengelola() or exists (booking_staff milik auth.uid())`); tulis `services`/`staff` hanya pengelola (tanpa delete staf). `booking_staff`: select bila booking milik `auth.uid()` atau `is_pengelola()`; tanpa policy tulis. Grant service_role seperti migrasi `service_role_grants`.
  - `public.addon_revenue(p_from date, p_to date) returns bigint` — Σ subtotal penugasan dari booking `lunas` per tanggal main WIB; hanya pengelola (raise bila bukan).
- Produces (tes): `makeStaff(kind, name?) : Promise<string>`, `dayAt(offsetDays, hour): string` (WIB), `dayDate(offsetDays): string` di helpers; cleanup ikut menghapus staf uji (setelah booking uji dihapus).

- [ ] **Step 1: Tulis tes yang gagal di `tests/db/addons.test.ts`** — pakai tanggal `dayAt(12, h)` supaya tidak bentrok dengan data demo. Karena staf demo ikut kolam, tes "penuh" dulu menghitung staf aktif jenis itu (`admin`) dan memenuhi semuanya dengan booking di lapangan uji berbeda. Kasus:
  - `penugasan wasit menambah total dan tersimpan` → `total_price` = harga lapangan + 50000×jam; satu baris `booking_staff` dengan `price_per_hour` 50000.
  - `semua wasit penuh ditolak utuh` → error `Wasit sudah penuh di jam itu`; tidak ada booking baru milik penyewa itu.
  - `dua pemesanan bersamaan untuk wasit terakhir, hanya satu berhasil`.
  - `staf dilepas saat kedaluwarsa` (set `expires_at` lampau via admin) dan `saat dibatalkan pengelola`.
  - `tarif diubah, total lama tetap` (pulihkan tarif di `finally`).
  - `staf nonaktif tidak ditugaskan` (nonaktifkan semua wasit lain sementara; pulihkan).
  - `layanan nonaktif ditolak` → `Layanan itu sedang tidak tersedia` (pulihkan).
  - `get_staff_schedule tanpa nama dan menandai jam sibuk` (anon; kolom hanya kind/price_per_hour/slot/busy_hours).
  - `pengunjung tidak bisa membaca staff dan booking_staff` (anon select → kosong/error).
  - `booking tanpa layanan tetap berjalan dengan 3 parameter`.
- [ ] **Step 2: Jalankan** `npx vitest run tests/db/addons.test.ts` — Expected: FAIL (fungsi/tabel belum ada).
- [ ] **Step 3: Tulis migrasi `20261210000300_addons.sql`** sesuai Interfaces.
- [ ] **Step 4: Minta pengguna menjalankan** `npx supabase db push --remote`, lalu tunggu konfirmasinya (Claude tidak menjalankan push).
- [ ] **Step 5: Jalankan** `npm run test:db` — Expected: semua lulus (tes lama + baru).
- [ ] **Step 6: Commit** `feat(db): staf, layanan tambahan, dan penugasan otomatis`

### Task 2: Logika klien dan data

**Files:**
- Create: `src/lib/booking/addons.ts`, `tests/unit/addons.test.ts`
- Modify: `src/lib/types.ts`, `src/lib/data.ts`

**Interfaces:**
- Consumes: `get_staff_schedule` (Task 1).
- Produces:
  - `types.ts`: `ServiceKind = 'wasit' | 'fotografer'`; `StaffSlot { kind: ServiceKind; price_per_hour: number; slot: number; busy_hours: number[] }`; `BookingStaff { kind: ServiceKind; price_per_hour: number; subtotal: number; staff: { name: string } | null }`.
  - `addons.ts`: `SERVICE_LABEL: Record<ServiceKind, string>` (`'Wasit'`, `'Fotografer'`); `ServiceOffer { kind; pricePerHour: number }`; `offers(schedule: StaffSlot[]): ServiceOffer[]` (unik per jenis, urutan wasit lalu fotografer); `isAvailable(schedule, kind, start: number, hours: number): boolean` (ada satu `slot` yang tidak sibuk di semua jam `start..start+hours-1`); `addonSubtotal(pricePerHour, hours): number`.
  - `data.ts`: `getStaffSchedule(date: string): Promise<StaffSlot[]>`.
- [ ] **Step 1: Tes unit gagal** di `tests/unit/addons.test.ts`: dua slot kosong di jam berbeda → `isAvailable(…, 19, 2)` false dan `(…, 19, 1)` true; satu slot kosong penuh → true; jenis tanpa slot → false; `offers` unik dan berurutan; `addonSubtotal(50000, 3)` = 150000.
- [ ] **Step 2: Jalankan** `npm test` — Expected: FAIL modul belum ada.
- [ ] **Step 3: Implementasi** `addons.ts`, tipe, `getStaffSchedule`.
- [ ] **Step 4: Jalankan** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: logika ketersediaan tambahan`

### Task 3: Pilih tambahan saat booking

**Files:**
- Modify: `src/app/lapangan/[id]/page.tsx`, `src/app/lapangan/[id]/SlotPicker.tsx`, `src/app/lapangan/actions.ts`

**Interfaces:**
- Consumes: `getStaffSchedule`, `offers`, `isAvailable`, `addonSubtotal`, `SERVICE_LABEL`, `create_booking(..., p_services)`.
- Produces: `SlotPicker` prop `schedule: StaffSlot[]`; form field berulang `services` (nilai `wasit`/`fotografer`); `createBooking` memvalidasi nilai terhadap daftar yang dikenal dan meneruskan `p_services`.
- [ ] **Step 1:** Jadwal memuat `getStaffSchedule(tanggal)` paralel dengan `getTakenSlots`.
- [ ] **Step 2:** `SlotPicker` — state `addons: Set<ServiceKind>`. Saat ada pilihan jam dan `offers(schedule)` tidak kosong, bilah bawah menampilkan baris toggle (`aria-pressed`, ikon `Flag` untuk wasit dan `Camera` untuk fotografer dari lucide, teks "Wasit +50rb/jam"). Tidak tersedia → `disabled` dengan teks "Penuh di jam ini". Saat seleksi jam berubah, centang yang jadi tidak tersedia dilepas dan baris status singkat menjelaskannya ("Wasit penuh di jam baru, dilepas"). Total = jam lapangan + subtotal tambahan; tampilkan rincian ringkas di bawah total ("Lapangan Rp300.000 + Wasit Rp100.000"). Padding bawah halaman disesuaikan supaya ubin terakhir tidak tertutup bilah.
- [ ] **Step 3:** `createBooking` membaca `formData.getAll('services')`, menyaring ke jenis yang dikenal, mengirim `p_services`. Pesan P0001 diteruskan seperti sekarang; error penuh menampilkan tautan "Muat ulang jadwal" yang sudah ada.
- [ ] **Step 4: Verifikasi** — `npx tsc --noEmit`, `npm run lint`, `npm test`; browser 375px: pilih 19.00–21.00, centang wasit, total berubah, booking berhasil, detail tampil. Penuhkan wasit lewat data uji/akun lain → toggle "Penuh di jam ini".
- [ ] **Step 5: Commit** `feat: pilih wasit dan fotografer saat booking`

### Task 4: Tampilkan tambahan di booking penyewa

**Files:**
- Modify: `src/lib/data.ts` (select `booking_staff(kind, price_per_hour, subtotal, staff(name))` di `getBooking` dan `getMyBookings`; tipe `BookingWithCourt` ditambah `booking_staff: BookingStaff[]`), `src/app/booking/[id]/page.tsx`, `src/app/booking-saya/page.tsx`
- [ ] **Step 1:** Detail booking: rincian per jam lapangan kini dicocokkan dengan `total_price − Σ subtotal` (bukan total). Baris tambahan: "Wasit · 2 jam" + subtotal, dengan "Bertugas: {nama}" di bawahnya (fallback "Ditugaskan pengelola" bila nama tak terbaca).
- [ ] **Step 2:** Booking saya: tanda ikon + teks per tambahan di baris booking.
- [ ] **Step 3: Verifikasi** — tsc, lint, test; browser 375px pada booking dengan dan tanpa tambahan; booking lama tetap menampilkan rincian per jam.
- [ ] **Step 4: Commit** `feat: rincian tambahan di booking penyewa`

### Task 5: Pengelola — tab Staf, dasbor, pemasukan

**Files:**
- Create: `src/app/pengelola/staf/page.tsx`, `src/app/pengelola/staf/StaffForm.tsx`
- Modify: `src/app/pengelola/AdminTabs.tsx` (tab "Staf" di antara Lapangan dan Pemasukan), `src/app/pengelola/actions.ts` (`saveService`, `toggleService`, `saveStaff`, `toggleStaff`; validasi di server, cek `.select()` mengembalikan baris), `src/lib/admin-data.ts` (`getServices`, `getAllStaff`, `getBookingsOn` ikut `booking_staff(kind, staff(name))`, `getAddonRevenue`), `src/app/pengelola/page.tsx`, `src/app/pengelola/pemasukan/page.tsx`
- Create: `src/lib/staff-form.ts` + `tests/unit/staff-form.test.ts` (`parseStaffForm`, `parseServiceForm`, pola sama dengan `court-form.ts`)
- [ ] **Step 1: Tes unit gagal** untuk `parseStaffForm` (nama wajib 1–60 karakter, jenis valid) dan `parseServiceForm` (tarif bulat > 0 dan ≤ 10.000.000).
- [ ] **Step 2: Jalankan** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implementasi** parser, actions, halaman Staf (bagian "Layanan": tarif + switch aktif per jenis; bagian "Staf": daftar dengan switch aktif dan ubah nama, form tambah), dasbor (nama staf per baris booking), pemasukan (angka "Dari tambahan").
- [ ] **Step 4: Verifikasi** — `npm test` PASS, tsc, lint; browser 375px dan 1280px: tambah staf, nonaktifkan, ubah tarif, lihat dasbor dan pemasukan.
- [ ] **Step 5: Commit** `feat: pengelola mengatur staf dan tarif tambahan`

### Task 6: Data demo, dokumentasi, dan pemeriksaan akhir

**Files:**
- Modify: `scripts/reset-demo.ts` (tarif awal, staf demo dengan ID tetap: 2 wasit, 1 fotografer; beberapa booking contoh dengan tambahan termasuk hari ini, `booking_staff` diisi via admin dengan subtotal benar dan `total_price` termasuk tambahan), `README.md` (fitur tambahan), `PRODUCT.md` (operating context)
- [ ] **Step 1:** Ubah reset-demo, jalankan `npm run reset-demo` dua kali — Expected: sukses, ID staf tetap.
- [ ] **Step 2:** Semua: `npm test`, `npm run test:db`, `npm run lint`, `npm run build` — Expected: lulus.
- [ ] **Step 3:** `impeccable detect --json` untuk `/`, `/lapangan/<A>`, dan cek 375px/1280px semua layar yang berubah — Expected: hanya peringatan font pilihan pengguna.
- [ ] **Step 4: Commit** `chore: data demo dan dokumentasi tambahan`
