import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getBookingsOn, getAllCourts, type AdminBooking } from '@/lib/admin-data';
import { addDays, wibDateString } from '@/lib/booking/time';
import { serverNow } from '@/lib/clock';
import { formatJam, formatRupiah, formatTanggal } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { CancelButton } from './CancelButton';
import { sortAddons } from '@/lib/data';
import { SERVICE_LABEL, activeAddons } from '@/lib/booking/addons';
import { SERVICE_ICON } from '@/components/ServiceTag';

export const metadata: Metadata = { title: 'Dasbor · Lapangin' };

const iconBtn =
  'inline-flex size-11 items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:bg-page';

export default async function DasborPage({ searchParams }: PageProps<'/pengelola'>) {
  const sp = await searchParams;
  const today = wibDateString(new Date(await serverNow()));
  const date = typeof sp.tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.tanggal) ? sp.tanggal : today;

  const [bookings, courts] = await Promise.all([getBookingsOn(date), getAllCourts()]);
  const paid = bookings.filter((b) => b.status === 'lunas');
  const waiting = bookings.filter((b) => b.status === 'menunggu_bayar');
  const revenue = paid.reduce((s, b) => s + b.total_price, 0);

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

      <div className="mt-6 space-y-6">
        {courts.map((court) => {
          const items = bookings.filter((b) => b.court_id === court.id);
          return (
            <section key={court.id} aria-labelledby={`c-${court.id}`}>
              <h2 id={`c-${court.id}`} className="mb-2 flex items-center gap-2 text-[15px] font-bold text-ink">
                {court.name}
                {!court.is_active && <span className="rounded-full bg-slot-taken px-2 py-0.5 text-xs font-semibold text-ink-soft">Nonaktif</span>}
              </h2>
              {items.length === 0 ? (
                <p className="rounded-[14px] border border-dashed border-line px-4 py-3 text-sm text-ink-soft">Belum ada booking.</p>
              ) : (
                <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-white">
                  {items.map((b) => <BookingRow key={b.id} b={b} />)}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function BookingRow({ b }: { b: AdminBooking }) {
  const time = `${formatJam(b.start_at)}–${formatJam(b.end_at)}`;
  const cancellable = b.status === 'lunas' || b.status === 'menunggu_bayar';
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
        <p className="tabular shrink-0 text-[15px] font-extrabold text-ink sm:w-[104px]">{time}</p>
        <div className="min-w-0 flex-1">
          <Link href={`/booking/${b.id}`} className="block truncate font-semibold text-ink hover:underline">
            {b.profiles?.full_name ?? 'Tanpa nama'}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusBadge status={b.status} />
            <span className="tabular text-sm text-ink-soft">{formatRupiah(b.total_price)}</span>
          </div>
          {activeAddons(b.status, b.booking_staff).length > 0 && (
            <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
              {activeAddons(b.status, sortAddons(b.booking_staff)).map((a) => {
                const Icon = SERVICE_ICON[a.kind];
                return (
                  <li key={a.kind} className="inline-flex items-center gap-1">
                    <Icon className="size-3 shrink-0" aria-hidden />
                    <span className="sr-only">{SERVICE_LABEL[a.kind]}:</span>
                    {a.staff?.name ?? SERVICE_LABEL[a.kind]}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      {cancellable && <CancelButton id={b.id} label={`${b.courts?.name ?? ''} ${time}`} />}
    </li>
  );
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
