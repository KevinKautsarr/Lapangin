# Perbaikan Hasil Audit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menutup 3 temuan P2 dan 4 temuan P3 dari audit 10 Des 2026 (skor 15/20) tanpa mengubah tampilan atau alur yang sudah berjalan.

**Architecture:** Logika "tanggal awal" dan "keadaan hari" jadi fungsi murni di `src/lib/booking` (diuji unit), lalu dipakai beranda dan jadwal. Perbaikan tarif ada di migrasi baru yang mengganti `create_booking`. Sisanya perubahan kelas CSS dan token di `globals.css`.

**Tech Stack:** Next.js 16.5 (App Router, cacheComponents), Tailwind CSS v4 `@theme`, Supabase PostgreSQL, Vitest.

**Spec:** `.impeccable/audit/2026-12-10T16-10-20Z__project.md`

## Global Constraints

- Semua teks antarmuka berbahasa Indonesia, kalimat biasa, tanpa huruf kapital semua.
- Status slot tidak boleh dibedakan hanya dengan warna; target sentuh minimal 44px.
- Warna hanya lewat token di `@theme` (`src/app/globals.css`); tidak menambah warna, font, atau radius baru.
- Next.js 16: baca `node_modules/next/dist/docs/` sebelum memakai API yang belum dipakai di repo.
- Migrasi dikirim oleh pengguna sendiri (`npx supabase db push --remote`); pelaksana tidak menjalankannya.
- Commit per task, tanpa baris Co-Authored-By; tidak push kecuali pengguna memintanya saat itu.
- Tes: `npm test` (unit), `npm run test:db` (database, setelah migrasi dikirim), `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Review Focus

1. Tepat pukul 22.00.00 WIB: sebelum itu tanggal awal = hari ini, mulai saat itu = besok (slot 22.00 berstatus `lewat` saat `startAt <= now`).
2. Penyewa memilih "Hari ini" sendiri lewat `?tanggal=` setelah tutup: halaman tetap menampilkan hari ini dengan teks "sudah tutup", tidak dialihkan.
3. Beranda setelah tutup: tautan jam membawa `tanggal` besok, supaya jadwal membuka hari dan jam yang sama.
4. Hari dengan jam tersisa terisi semua dan sisanya lewat: disebut "penuh", bukan "tutup".
5. Tautan lewati benar-benar memindahkan fokus keyboard ke konten (target punya `tabIndex={-1}`).

---

### Task 1: Bedakan "penuh" dan "sudah tutup", buka besok setelah tutup

**Files:**
- Modify: `src/lib/booking/time.ts` (tambah `defaultDate`)
- Modify: `src/lib/booking/slots.ts` (tambah `dayState`)
- Modify: `src/app/page.tsx` (`Today`, `CourtList`)
- Modify: `src/app/lapangan/[id]/page.tsx` (tanggal awal), `src/app/lapangan/[id]/SlotPicker.tsx` (teks ringkasan)
- Test: `tests/unit/time.test.ts`, `tests/unit/slots.test.ts`

**Interfaces:**
- Produces: `defaultDate(now: Date): string` (tanggal WIB "YYYY-MM-DD"); `dayState(slots: Pick<Slot, 'status'>[]): 'buka' | 'penuh' | 'tutup'`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tests/unit/time.test.ts
describe('defaultDate', () => {
  it('hari ini selama slot 22.00 belum lewat', () => {
    expect(defaultDate(new Date('2026-12-10T21:59:59+07:00'))).toBe('2026-12-10');
  });
  it('besok mulai 22.00 WIB', () => {
    expect(defaultDate(new Date('2026-12-10T22:00:00+07:00'))).toBe('2026-12-11');
    expect(defaultDate(new Date('2026-12-10T23:30:00+07:00'))).toBe('2026-12-11');
  });
});

// tests/unit/slots.test.ts
describe('dayState', () => {
  it('buka bila ada jam kosong', () => {
    expect(dayState([{ status: 'lewat' }, { status: 'kosong' }])).toBe('buka');
  });
  it('tutup bila semua jam sudah lewat', () => {
    expect(dayState([{ status: 'lewat' }, { status: 'lewat' }])).toBe('tutup');
  });
  it('penuh bila jam tersisa terisi semua', () => {
    expect(dayState([{ status: 'lewat' }, { status: 'terisi' }])).toBe('penuh');
  });
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `npx vitest run tests/unit/time.test.ts tests/unit/slots.test.ts`
Expected: FAIL, `defaultDate is not a function` / `dayState is not a function`.

- [ ] **Step 3: Implementasi**

`defaultDate(now)`: hari ini, kecuali `now >= wibHourToDate(today, CLOSE_HOUR - 1)`, maka `addDays(today, 1)`. `dayState`: `'buka'` bila ada `kosong`; `'tutup'` bila semua `lewat`; selain itu `'penuh'`. `bookableDates` tidak diubah (batas 14 hari dijaga database).

- [ ] **Step 4: Jalankan, pastikan lulus**

Run: `npx vitest run tests/unit/time.test.ts tests/unit/slots.test.ts`
Expected: PASS.

- [ ] **Step 5: Pakai di beranda**

`src/app/page.tsx`: `CourtList` dan `Today` memakai `const day = defaultDate(now)` menggantikan `today`. Teks hero: `Jam kosong hari ini, {tanggal}.` bila `day` = hari ini, `Jam kosong besok, {tanggal}.` bila besok (sisa kalimat "Ketuk jamnya untuk pesan." tetap). Tautan jam: `/lapangan/{id}?tanggal={day}&jam={h}`. Teks kosong per lapangan: `dayState` = `'penuh'` → "Penuh untuk hari ini." (atau "Penuh untuk besok."), tautan "Lihat besok" ke `addDays(day, 1)`. Label "{n} jam kosong hari ini" ikut jadi "besok" bila perlu.

- [ ] **Step 6: Pakai di jadwal**

`src/app/lapangan/[id]/page.tsx`: tanpa `?tanggal=` yang sah, `tanggal = defaultDate(now)` (bukan `dates[0]`); `?tanggal=` hari ini tetap dihormati (Review Focus 2). `SlotPicker.tsx`: teks di atas grid saat `freeCount === 0` — `tutup`: "Jam di tanggal ini sudah lewat semua." + tautan "Lihat besok" (`?tanggal=` hari berikutnya, `scroll={false}`), hanya bila tanggal berikutnya ada di `dates`; `penuh`: "Tidak ada jam kosong di tanggal ini." (tetap).

- [ ] **Step 7: Verifikasi**

Run: `npm test && npx tsc --noEmit && npm run lint`
Expected: semua lulus. Cek di browser (dev server) bahwa sebelum 22.00 beranda dan jadwal tetap menampilkan hari ini.

- [ ] **Step 8: Commit**

```bash
git add src/lib/booking tests/unit src/app/page.tsx "src/app/lapangan/[id]"
git commit -m "fix: bedakan penuh dan sudah tutup, buka besok setelah jam tutup"
```

### Task 2: `create_booking` membaca tarif tambahan sekali

**Files:**
- Create: `supabase/migrations/20261210000400_addons_tariff_once.sql`
- Test: `tests/db/addons.test.ts` (tes yang ada)

**Interfaces:**
- Consumes: `create_booking(p_court_id uuid, p_start_at timestamptz, p_hours int, p_services service_kind[] default '{}')` dari migrasi `20261210000300_addons.sql`; tanda tangan dan pesan galat tidak berubah.

- [ ] **Step 1: Tulis migrasi**

`create or replace function public.create_booking(...)` dengan isi yang sama seperti di `20261210000300_addons.sql`, kecuali: loop validasi layanan menyimpan tarif ke variabel per jenis (mis. `v_prices jsonb` atau dua variabel `v_price_wasit`, `v_price_fotografer`), dan loop penugasan memakai variabel itu untuk `price_per_hour` dan `subtotal` alih-alih membaca `services` lagi. Grant dan `security definer` + `search_path = public` sama dengan aslinya.

- [ ] **Step 2: Minta pengguna mengirim migrasi**

Pengguna menjalankan `npx supabase db push --remote`. Pelaksana menunggu konfirmasi.

- [ ] **Step 3: Verifikasi**

Run: `npm run test:db`
Expected: 32/32 lulus, termasuk "harga campuran dihitung server dan tersimpan meski harga diubah" dan tes tarif tambahan di `addons.test.ts`. Ini refactor tanpa tes merah baru: kondisi balapan tidak bisa direproduksi secara deterministik; tes yang ada menjaga perilakunya tidak berubah.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20261210000400_addons_tariff_once.sql
git commit -m "fix(db): tarif tambahan dibaca sekali saat booking"
```

### Task 3: Reduced motion hanya mematikan gerak; tautan lewati ke konten

**Files:**
- Modify: `src/app/globals.css` (blok `prefers-reduced-motion`)
- Modify: `src/app/lapangan/[id]/SlotPicker.tsx` (animasi `fade-up`, `active:scale-[0.97]`)
- Modify: `src/app/page.tsx` (zoom foto `group-hover:scale-[1.04]`)
- Modify: `src/app/layout.tsx` (tautan lewati + pembungkus `#konten`)

- [ ] **Step 1: Ganti aturan global**

Hapus blok `*, *::before, *::after { animation-duration: 0.01ms; transition-duration: 0.01ms }`. Tambah varian `motion-reduce:` di tiga tempat gerak: `motion-reduce:animate-none` pada ringkasan pilihan, `motion-reduce:active:scale-100` pada tile slot, `motion-reduce:group-hover:scale-100` pada foto lapangan. Transisi warna tidak disentuh.

- [ ] **Step 2: Tautan lewati**

Di `layout.tsx`, sebelum `<Header />`: `<a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-ink">Lewati ke konten</a>`. Bungkus `children` dengan `<div id="konten" tabIndex={-1} className="flex flex-1 flex-col outline-none">`.

- [ ] **Step 3: Verifikasi**

Run: `npx tsc --noEmit && npm run lint && npm run build`
Expected: lulus. Di browser: tekan Tab sekali di beranda → "Lewati ke konten" terlihat; Enter → Tab berikutnya jatuh di kartu lapangan pertama, bukan header (Review Focus 5). Cari di CSS hasil build bahwa `0.01ms` tidak ada lagi.

- [ ] **Step 4: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx src/app/page.tsx "src/app/lapangan/[id]/SlotPicker.tsx"
git commit -m "fix(a11y): reduced motion hanya mematikan gerak, tambah tautan lewati ke konten"
```

### Task 4: Polish — token scrim dan bayangan, hero 1024px, kata yatim

**Files:**
- Modify: `src/app/globals.css` (`@theme`: `--shadow-card`, `--shadow-raised`; utilitas scrim)
- Modify: `src/app/(auth)/layout.tsx`, `src/app/(auth)/masuk/page.tsx`, `src/app/(auth)/daftar/page.tsx`, `src/app/lapangan/[id]/page.tsx`, `src/app/page.tsx`, `src/app/lapangan/[id]/SlotPicker.tsx`, `src/components/PitchBackdrop.tsx`

- [ ] **Step 1: Token**

Di `@theme`: `--shadow-card: 0 10px 30px -18px color-mix(in oklab, var(--color-primary-dark) 35%, transparent);` dan `--shadow-raised: 0 30px 60px -28px color-mix(in oklab, var(--color-primary-dark) 75%, black);`. Ganti `shadow-[...]` di kartu beranda dan panel Pesananmu jadi `shadow-card`, kartu masuk/daftar jadi `shadow-raised`. Gradien scrim di jadwal dan auth serta garis rumput di `PitchBackdrop` memakai `color-mix(in oklab, var(--color-primary-dark|--color-primary) N%, transparent)` dengan persentase yang sama dengan nilai rgb sekarang. Hasil visual tidak boleh berubah.

- [ ] **Step 2: Hero 1024px**

Daftar aturan main di hero beranda tampil mulai `xl` (`hidden xl:grid`, `xl:flex` untuk baris hero) alih-alih `lg`.

- [ ] **Step 3: Kata yatim**

`text-pretty` pada paragraf subjudul di `masuk/page.tsx` dan `daftar/page.tsx`.

- [ ] **Step 4: Verifikasi**

Run: `npm test && npx tsc --noEmit && npm run lint && npm run build`
Expected: lulus. `grep -rn "rgb(" src --include=*.tsx | grep -v opengraph` kosong. Screenshot 375, 1024, 1440 beranda/jadwal/masuk: tampilan sama seperti sebelum task ini, kecuali hero 1024 tanpa daftar aturan main.

- [ ] **Step 5: Commit**

```bash
git add src
git commit -m "style: token untuk scrim dan bayangan, rapikan hero 1024px dan subjudul masuk/daftar"
```

### Task 5: Audit ulang

- [ ] **Step 1:** Jalankan `/impeccable audit` lagi pada situs (dev server atau situs live setelah pengguna push). Expected: tidak ada lagi temuan P2; skor ≥ 17/20.
