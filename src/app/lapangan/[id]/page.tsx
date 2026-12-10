import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft } from 'lucide-react';
import { getCourt, getTakenSlots } from '@/lib/data';
import { buildSlots } from '@/lib/booking/slots';
import { bookableDates, wibDateString } from '@/lib/booking/time';
import { SlotPicker, type SlotView } from './SlotPicker';

export default function JadwalPage(props: PageProps<'/lapangan/[id]'>) {
  return (
    <main className="flex-1">
      <Suspense fallback={<JadwalSkeleton />}>
        <Jadwal {...props} />
      </Suspense>
    </main>
  );
}

async function Jadwal({ params, searchParams }: PageProps<'/lapangan/[id]'>) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const court = await getCourt(id);
  if (!court) notFound();

  const now = new Date();
  const dates = bookableDates(now);
  const tanggal = typeof sp.tanggal === 'string' && dates.includes(sp.tanggal) ? sp.tanggal : dates[0];
  const jam = typeof sp.jam === 'string' ? Number(sp.jam) : null;

  const slots = buildSlots(tanggal, court, await getTakenSlots(court.id, tanggal), now);
  const view: SlotView[] = slots.map((s) => ({
    hour: s.hour,
    status: s.status,
    price: s.price,
    startAt: s.startAt.toISOString(),
  }));

  return (
    <>
      <div className="bg-primary-dark text-white">
        <div className="mx-auto w-full max-w-5xl px-4 pt-2 pb-5">
          <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-white/75 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden /> Semua lapangan
          </Link>
          <h1 className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.02em] sm:text-4xl">{court.name}</h1>
          {court.description && <p className="mt-1 text-[15px] text-white/70">{court.description}</p>}
          {!court.is_active && (
            <p className="mt-3 inline-block rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold">
              Lapangan ini sedang tidak dibuka.
            </p>
          )}
        </div>
      </div>
      <SlotPicker
        key={`${court.id}-${tanggal}`}
        court={{ id: court.id, name: court.name, price_day: court.price_day, price_night: court.price_night }}
        dates={dates}
        tanggal={tanggal}
        today={wibDateString(now)}
        slots={view}
        initialHour={jam !== null && Number.isInteger(jam) ? jam : null}
        bookable={court.is_active}
      />
    </>
  );
}

function JadwalSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-36 bg-primary-dark" />
      <div className="mx-auto mt-5 grid w-full max-w-5xl grid-cols-3 gap-2 px-4 sm:grid-cols-5">
        {Array.from({ length: 15 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-line/60" />
        ))}
      </div>
    </div>
  );
}
