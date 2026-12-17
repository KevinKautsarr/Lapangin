import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { ChevronRight, Repeat } from 'lucide-react';
import type { Metadata } from 'next';
import { expireStale, getMyBookings, sortAddons, type BookingWithCourt } from '@/lib/data';
import { ServiceTag } from '@/components/ServiceTag';
import { activeAddons } from '@/lib/booking/addons';
import { repeatDate, repeatHref } from '@/lib/booking/repeat';
import { chipTanggal } from '@/lib/format';
import { getCurrentProfile } from '@/lib/supabase/server';
import { serverNow } from '@/lib/clock';
import { formatJam, formatRupiah, formatTanggal } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { btnSolid } from '@/components/styles';

export const metadata: Metadata = { title: 'Booking saya · Lapangin' };

export default function BookingSayaPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-10">
      <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-ink">Booking saya</h1>
      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-[14px] bg-line/50" aria-hidden />}>
        <Lists />
      </Suspense>
    </main>
  );
}

async function Lists() {
  await connection();
  const profile = await getCurrentProfile();
  if (!profile) redirect('/masuk?next=/booking-saya');
  await expireStale();
  const all = await getMyBookings(profile.id);
  const now = await serverNow();
  const upcoming = all
    .filter((b) => Date.parse(b.end_at) > now && (b.status === 'lunas' || b.status === 'menunggu_bayar'))
    .reverse();
  const history = all.filter((b) => !upcoming.includes(b));

  if (all.length === 0) {
    return (
      <div className="mt-6 rounded-[14px] border border-dashed border-line bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-ink">Belum ada booking</h2>
        <p className="mt-1 text-ink-soft">Cari jam kosong dan pesan lapangan pertamamu.</p>
        <Link href="/" className={`${btnSolid} mt-5`}>Cari jadwal kosong</Link>
      </div>
    );
  }

  return (
    <>
      <Group title="Akan datang" items={upcoming} empty="Tidak ada booking yang akan datang." />
      <Group title="Riwayat" items={history} empty="Belum ada riwayat." now={now} />
    </>
  );
}

function Group({ title, items, empty, now }: { title: string; items: BookingWithCourt[]; empty: string; now?: number }) {
  return (
    <section className="mt-7">
      <h2 className="mb-2.5 text-[15px] font-bold text-ink">{title}</h2>
      {items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-dashed border-line bg-white px-4 py-4 text-sm text-ink-soft">
          <p>{empty}</p>
          {title === 'Akan datang' && (
            <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-slot-free px-4 font-semibold text-slot-free-ink hover:bg-slot-free-hover">
              Cari jam kosong
            </Link>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-white">
          {items.map((b) => (
            <li key={b.id}>
              <Link href={`/booking/${b.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-page">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-ink">{b.courts?.name ?? 'Lapangan'}</p>
                  <p className="tabular mt-0.5 text-sm text-ink-soft">
                    {formatTanggal(b.start_at)} · {formatJam(b.start_at)}–{formatJam(b.end_at)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={b.status} />
                    <span className="tabular text-sm font-semibold text-ink">{formatRupiah(b.total_price)}</span>
                    {activeAddons(b.status, sortAddons(b.booking_staff)).map((a) => (
                      <ServiceTag key={a.kind} kind={a.kind} />
                    ))}
                  </div>
                </div>
                <ChevronRight className="size-5 shrink-0 text-ink-mute" aria-hidden />
              </Link>
              {now !== undefined && b.status === 'lunas' && <Again b={b} now={now} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Riwayat yang sudah dimainkan: pesan lagi di hari dan jam yang sama. */
function Again({ b, now }: { b: BookingWithCourt; now: number }) {
  const at = new Date(now);
  const href = repeatHref(
    { court_id: b.court_id, start_at: b.start_at, end_at: b.end_at, kinds: sortAddons(b.booking_staff).map((a) => a.kind) },
    at,
  );
  const date = repeatDate(new Date(b.start_at), at);
  if (!href || !date) return null;
  const c = chipTanggal(date);
  return (
    <div className="-mt-1.5 px-4 pb-3.5">
      <Link
        href={href}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-slot-free px-3 text-sm font-semibold text-slot-free-ink transition-colors hover:bg-slot-free-hover"
      >
        <Repeat className="size-4" aria-hidden />
        Pesan lagi · {c.hari}, {c.tgl} {c.bln}
      </Link>
    </div>
  );
}
