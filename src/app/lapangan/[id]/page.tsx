import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { courtPhoto } from '@/lib/court-photos';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft } from 'lucide-react';
import { getCourt, getStaffSchedule, getTakenSlots } from '@/lib/data';
import { buildSlots } from '@/lib/booking/slots';
import { MAX_HOURS, bookableDates, defaultDate, wibDateString } from '@/lib/booking/time';
import { parseLayanan } from '@/lib/booking/repeat';
import { SlotPicker, type SlotView } from './SlotPicker';

export default function JadwalPage(props: PageProps<'/lapangan/[id]'>) {
  return (
    <main className="flex flex-1 flex-col">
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
  const tanggal = typeof sp.tanggal === 'string' && dates.includes(sp.tanggal) ? sp.tanggal : defaultDate(now);
  const jam = typeof sp.jam === 'string' ? Number(sp.jam) : null;
  const durasi = typeof sp.durasi === 'string' ? Number(sp.durasi) : 1;

  const photo = courtPhoto(court.id);
  const [taken, schedule] = await Promise.all([getTakenSlots(court.id, tanggal), getStaffSchedule(tanggal)]);
  const slots = buildSlots(tanggal, court, taken, now);
  const view: SlotView[] = slots.map((s) => ({
    hour: s.hour,
    status: s.status,
    price: s.price,
    startAt: s.startAt.toISOString(),
  }));

  return (
    <>
      <div className="relative isolate overflow-hidden bg-primary-dark text-white">
        {photo && (
          <>
            <Image src={photo.src} alt={photo.alt} fill preload sizes="100vw" className="-z-20 object-cover object-[50%_65%]" />
            {/* Hijau tua di atas (link kembali) dan di bawah (judul) supaya teks putih tetap terbaca di atas foto. */}
            <div className="absolute inset-0 -z-10 scrim-hero" />
          </>
        )}
        <div className={`mx-auto flex w-full max-w-6xl flex-col px-4 pt-2 pb-5 ${photo ? 'min-h-[236px] justify-between sm:min-h-[320px] sm:pb-7 lg:min-h-[280px]' : ''}`}>
          <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl px-2 text-sm font-semibold text-white/90 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden /> Semua lapangan
          </Link>
          <div>
          <h1 className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-balance sm:text-4xl">{court.name}</h1>
          {court.description && <p className="mt-1 text-[15px] text-white/80">{court.description}</p>}
          {!court.is_active && (
            <p className="mt-3 inline-block rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold">
              Lapangan ini sedang tidak dibuka.
            </p>
          )}
          </div>
        </div>
      </div>
      <SlotPicker
        key={`${court.id}-${tanggal}`}
        court={{ id: court.id, name: court.name, price_day: court.price_day, price_night: court.price_night }}
        dates={dates}
        tanggal={tanggal}
        today={wibDateString(now)}
        slots={view}
        schedule={schedule}
        initialHour={jam !== null && Number.isInteger(jam) ? jam : null}
        initialHours={Number.isInteger(durasi) && durasi >= 1 && durasi <= MAX_HOURS ? durasi : 1}
        initialServices={parseLayanan(sp.layanan)}
        bookable={court.is_active}
      />
    </>
  );
}

function JadwalSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-[236px] bg-primary-dark sm:h-[320px] lg:h-[280px]" />
      <div className="mx-auto mt-5 grid w-full max-w-6xl grid-cols-3 gap-2 px-4 sm:grid-cols-5">
        {Array.from({ length: 15 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-line/60" />
        ))}
      </div>
    </div>
  );
}
