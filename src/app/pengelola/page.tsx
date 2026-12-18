import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { getBookingsOn, getAllCourts, type AdminBooking } from '@/lib/admin-data';
import { courtDay } from '@/lib/booking/day-grid';
import { addDays, wibDateString, wibHour } from '@/lib/booking/time';
import { serverNow } from '@/lib/clock';
import { formatJam, formatRupiah, formatTanggal } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { sortAddons } from '@/lib/data';
import type { Court } from '@/lib/types';
import { DayGrid, type GridCourt } from './DayGrid';

export const metadata: Metadata = { title: 'Dasbor · Lapangin' };

const iconBtn =
  'inline-flex size-11 items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:bg-page';

export default async function DasborPage({ searchParams }: PageProps<'/pengelola'>) {
  const sp = await searchParams;
  const now = await serverNow();
  const today = wibDateString(new Date(now));
  const date = typeof sp.tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.tanggal) ? sp.tanggal : today;

  const [bookings, courts] = await Promise.all([getBookingsOn(date), getAllCourts()]);
  const paid = bookings.filter((b) => b.status === 'lunas' && b.kind !== 'tutup');
  const waiting = bookings.filter((b) => b.status === 'menunggu_bayar');
  const revenue = paid.reduce((s, b) => s + b.total_price, 0);
  const ended = bookings.filter((b) => (b.status === 'batal' || b.status === 'kedaluwarsa') && b.kind !== 'tutup');
  // Lapangan nonaktif hanya ikut tampil bila masih punya booking di hari itu.
  const grid = courts
    .map((c) => toGridCourt(c, bookings, date, now))
    .filter((c) => c.isActive || c.blocks.length > 0);
  const fillable = grid.some((c) => c.isActive && c.free.some((f) => !f.past));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink">
            {date === today ? 'Hari ini' : 'Booking'}
          </h1>
          <p className="text-ink-soft">{formatTanggal(`${date}T12:00:00+07:00`)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/pengelola?tanggal=${addDays(date, -1)}`} className={iconBtn} aria-label="Hari sebelumnya">
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <form action="/pengelola" className="contents">
            <label htmlFor="tanggal" className="sr-only">Pilih tanggal</label>
            <input
              id="tanggal"
              type="date"
              name="tanggal"
              defaultValue={date}
              className="tabular min-h-11 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink"
            />
            <button type="submit" className="min-h-11 rounded-xl bg-primary-ink px-3 text-sm font-semibold text-white hover:bg-primary-dark">
              Lihat
            </button>
          </form>
          <Link href={`/pengelola?tanggal=${addDays(date, 1)}`} className={iconBtn} aria-label="Hari berikutnya">
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 rounded-[14px] border border-line bg-white sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="col-span-2 border-b border-line sm:col-span-1 sm:border-r sm:border-b-0">
          <Stat label="Pemasukan" value={formatRupiah(revenue)} strong />
        </div>
        <div className="border-r border-line">
          <Stat label="Lunas" value={`${paid.length} booking`} />
        </div>
        <Stat label="Menunggu bayar" value={`${waiting.length} booking`} />
      </dl>

      <div className="mt-6 mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-sm text-ink-soft">
        <p>{fillable ? 'Ketuk jam kosong untuk mengisi, atau booking untuk rinciannya.' : 'Ketuk booking untuk rinciannya.'}</p>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium">
          <Legend cls="bg-slot-free-hover" text="Lunas" />
          <Legend cls="bg-wait ring-1 ring-wait-ink/25 ring-inset" text="Menunggu bayar" />
          <Legend cls="bg-slot-taken" text="Tutup" />
        </ul>
      </div>
      {grid.length > 0 ? (
        <DayGrid key={date} courts={grid} date={date} nowHour={date === today ? wibHour(new Date(now)) : null} />
      ) : (
        <p className="rounded-[14px] border border-dashed border-line px-4 py-3 text-sm text-ink-soft">
          Belum ada lapangan aktif. Aktifkan atau tambah di tab Lapangan.
        </p>
      )}

      {ended.length > 0 && (
        <details className="group mt-4 rounded-[14px] border border-line bg-white">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
            Batal dan kedaluwarsa ({ended.length})
            <ChevronDown className="size-4 text-ink-soft transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="divide-y divide-line border-t border-line">
            {ended.map((b) => <EndedRow key={b.id} b={b} />)}
          </ul>
        </details>
      )}
    </>
  );
}

function Legend({ cls, text }: { cls: string; text: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={`size-3 rounded-[4px] ${cls}`} aria-hidden />
      {text}
    </li>
  );
}

function EndedRow({ b }: { b: AdminBooking }) {
  return (
    <li>
      <Link href={`/booking/${b.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm transition-colors hover:bg-page">
        <span className="tabular font-bold text-ink">{formatJam(b.start_at)}–{formatJam(b.end_at)}</span>
        <span className="text-ink-soft">{b.courts?.name}</span>
        <span className="min-w-0 truncate font-semibold text-ink">{bookingName(b)}</span>
        <span className="ml-auto"><StatusBadge status={b.status} /></span>
      </Link>
    </li>
  );
}

function bookingName(b: AdminBooking): string {
  if (b.kind === 'tutup') return b.label ?? 'Tutup';
  return (b.kind === 'manual' ? b.label : b.profiles?.full_name) ?? 'Tanpa nama';
}

function toGridCourt(court: Court, bookings: AdminBooking[], date: string, now: number): GridCourt {
  const { blocks, free } = courtDay(bookings.filter((b) => b.court_id === court.id), date, now);
  return {
    id: court.id,
    name: court.name,
    isActive: court.is_active,
    priceDay: court.price_day,
    priceNight: court.price_night,
    free,
    blocks: blocks.map(({ booking: b, start, hours }) => ({
      id: b.id,
      start,
      hours,
      name: bookingName(b),
      status: b.status,
      kind: b.kind ?? 'online',
      total: b.total_price,
      addons: sortAddons(b.booking_staff).map((a) => ({ kind: a.kind, staff: a.staff?.name ?? null })),
    })),
  };
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="min-w-0 px-4 py-3 sm:px-5 sm:py-4">
      <dt className="text-sm font-semibold text-ink-soft">{label}</dt>
      <dd className={`tabular mt-0.5 font-extrabold ${strong ? 'text-2xl text-primary-dark' : 'text-lg text-ink'}`}>
        {value}
      </dd>
    </div>
  );
}
