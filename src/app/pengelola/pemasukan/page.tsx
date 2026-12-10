import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getAddonRevenue, getRevenue } from '@/lib/admin-data';
import { wibDateString } from '@/lib/booking/time';
import { serverNow } from '@/lib/clock';
import { formatRupiah, formatTanggal } from '@/lib/format';

export const metadata: Metadata = { title: 'Pemasukan · Lapangin' };

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function shiftMonth(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

function lastDay(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

const iconBtn =
  'inline-flex size-11 items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:bg-page';

export default async function PemasukanPage({ searchParams }: PageProps<'/pengelola/pemasukan'>) {
  const sp = await searchParams;
  const thisMonth = wibDateString(new Date(await serverNow())).slice(0, 7);
  const ym = typeof sp.bulan === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.bulan) ? sp.bulan : thisMonth;
  const [rows, addon] = await Promise.all([
    getRevenue(`${ym}-01`, lastDay(ym)),
    getAddonRevenue(`${ym}-01`, lastDay(ym)),
  ]);
  const total = rows.reduce((s, r) => s + r.total, 0);
  const count = rows.reduce((s, r) => s + r.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.total));
  const [y, m] = ym.split('-').map(Number);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink">Pemasukan</h1>
          <p className="text-ink-soft">Dari booking lunas, dikelompokkan per tanggal main.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/pengelola/pemasukan?bulan=${shiftMonth(ym, -1)}`} className={iconBtn} aria-label="Bulan sebelumnya">
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <p className="min-w-32 text-center font-bold text-ink">{BULAN[m - 1]} {y}</p>
          <Link href={`/pengelola/pemasukan?bulan=${shiftMonth(ym, 1)}`} className={iconBtn} aria-label="Bulan berikutnya">
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 divide-x divide-line rounded-[14px] border border-line bg-white">
        <div className="px-4 py-4 sm:px-5">
          <dt className="text-sm font-semibold text-ink-soft">Total bulan ini</dt>
          <dd className="tabular mt-0.5 text-2xl font-extrabold text-primary-dark">{formatRupiah(total)}</dd>
          {addon > 0 && (
            <dd className="tabular mt-0.5 text-sm text-ink-soft">Dari tambahan {formatRupiah(addon)}</dd>
          )}
        </div>
        <div className="px-4 py-4 sm:px-5">
          <dt className="text-sm font-semibold text-ink-soft">Booking lunas</dt>
          <dd className="tabular mt-0.5 text-2xl font-extrabold text-ink">{count}</dd>
        </div>
      </dl>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-[14px] border border-dashed border-line px-4 py-6 text-center text-ink-soft">
          Belum ada pemasukan di bulan ini.
        </p>
      ) : (
        <table className="mt-6 w-full overflow-hidden rounded-[14px] border border-line bg-white text-sm">
          <caption className="sr-only">Pemasukan per hari, {BULAN[m - 1]} {y}</caption>
          <thead>
            <tr className="border-b border-line text-left text-ink-soft">
              <th scope="col" className="px-4 py-3 font-semibold">Tanggal</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Booking</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Pemasukan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.day}>
                <td className="px-4 py-3">
                  <Link href={`/pengelola?tanggal=${r.day}`} className="font-semibold text-ink hover:underline">
                    {formatTanggal(`${r.day}T12:00:00+07:00`)}
                  </Link>
                  <div className="mt-1.5 h-1.5 rounded-full bg-page" aria-hidden>
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(r.total / max) * 100}%` }} />
                  </div>
                </td>
                <td className="tabular px-4 py-3 text-right text-ink-soft">{r.count}</td>
                <td className="tabular px-4 py-3 text-right font-bold text-ink">{formatRupiah(r.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
