import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { ChevronRight, Moon, Sun } from 'lucide-react';
import { getActiveCourts, getTakenSlots } from '@/lib/data';
import { buildSlots } from '@/lib/booking/slots';
import { addDays, wibDateString } from '@/lib/booking/time';
import { formatRupiah, formatTanggal, jamLabel } from '@/lib/format';
import { CourtLines } from '@/components/CourtLines';
import { courtPhoto } from '@/lib/court-photos';

export default function Beranda() {
  return (
    <main className="flex-1">
      <section className="relative overflow-hidden bg-primary-dark text-white">
        <CourtLines className="pointer-events-none absolute inset-x-0 -bottom-24 mx-auto h-[320px] w-[min(900px,180%)] -translate-x-0 text-white/[0.08] max-sm:left-1/2 max-sm:-translate-x-1/2" />
        <div className="relative mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:pt-12 sm:pb-24">
          <h1 className="text-[34px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl">
            Mau main jam berapa?
          </h1>
          <Suspense fallback={<p className="mt-2 h-6 text-white/70" />}>
            <Today />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="lapangan-title" className="relative mx-auto -mt-10 w-full max-w-5xl px-4 pb-16 sm:-mt-14">
        <h2 id="lapangan-title" className="sr-only">Lapangan dan jam kosong hari ini</h2>
        <Suspense fallback={<CourtListSkeleton />}>
          <CourtList />
        </Suspense>
      </section>
    </main>
  );
}

async function Today() {
  await connection();
  return (
    <p className="mt-2 text-[15px] text-white/75">
      Jam kosong hari ini, {formatTanggal(new Date())}. Ketuk jamnya untuk pesan.
    </p>
  );
}

async function CourtList() {
  await connection();
  const now = new Date();
  const today = wibDateString(now);
  const courts = await getActiveCourts();
  const boards = await Promise.all(
    courts.map(async (court) => {
      const slots = buildSlots(today, court, await getTakenSlots(court.id, today), now);
      return { court, free: slots.filter((s) => s.status === 'kosong') };
    }),
  );

  if (boards.length === 0) {
    return (
      <div className="rounded-[14px] border border-line bg-white p-6 text-ink-soft">
        Belum ada lapangan yang dibuka. Coba lagi nanti.
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {boards.map(({ court, free }, i) => {
        const photo = courtPhoto(court.id);
        return (
        <li key={court.id} className="overflow-hidden rounded-[14px] border border-line bg-white sm:flex">
          {photo && (
            <div className="relative aspect-[5/2] bg-primary-dark sm:aspect-auto sm:w-56 sm:shrink-0 lg:w-64">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1024px) 256px, (min-width: 640px) 224px, 100vw"
                className="object-cover"
                preload={i === 0}
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
            <div className="min-w-0">
              <h3 className="text-[17px] leading-snug font-bold text-ink">{court.name}</h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
                <span className="inline-flex items-center gap-1">
                  <Sun className="size-3.5" aria-hidden /> {formatRupiah(court.price_day)}/jam
                </span>
                <span className="inline-flex items-center gap-1">
                  <Moon className="size-3.5" aria-hidden /> {formatRupiah(court.price_night)}/jam
                </span>
              </p>
            </div>
            <Link
              href={`/lapangan/${court.id}`}
              className="-mr-2 inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-xl px-2 text-sm font-semibold text-primary-ink hover:bg-slot-free/50"
            >
              Jadwal <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>

          {free.length > 0 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:px-5 sm:pb-5">
              {free.map((s) => (
                <Link
                  key={s.hour}
                  href={`/lapangan/${court.id}?jam=${s.hour}`}
                  aria-label={`Pesan ${court.name} jam ${jamLabel(s.hour)}`}
                  className="tabular flex min-h-11 shrink-0 items-center rounded-xl bg-slot-free px-3.5 text-[15px] font-bold text-slot-free-ink transition-colors hover:bg-primary-ink hover:text-white"
                >
                  {jamLabel(s.hour)}
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-3 px-4 pb-4 text-sm text-ink-soft sm:px-5 sm:pb-5">
              Penuh untuk hari ini.{' '}
              <Link href={`/lapangan/${court.id}?tanggal=${addDays(today, 1)}`} className="font-semibold text-primary-ink underline">
                Lihat besok
              </Link>
            </p>
          )}
          </div>
        </li>
        );
      })}
    </ul>
  );
}

function CourtListSkeleton() {
  return (
    <ul className="space-y-3" aria-hidden>
      {[0, 1, 2].map((i) => (
        <li key={i} className="h-[280px] animate-pulse rounded-[14px] border border-line bg-white sm:h-[132px]" />
      ))}
    </ul>
  );
}
