import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft } from 'lucide-react';
import { btnQuiet, panel } from '@/components/styles';
import { sortAddons, getBooking, getCourt, getStaffSchedule, getTakenSlots } from '@/lib/data';
import { RESCHEDULE_HOURS_BEFORE, canReschedule, rescheduleStarts } from '@/lib/booking/reschedule';
import { bookableDates, defaultDate, wibDateString } from '@/lib/booking/time';
import { serverNow } from '@/lib/clock';
import { getCurrentProfile } from '@/lib/supabase/server';
import { MovePicker } from './MovePicker';

export const metadata: Metadata = { title: 'Pindah jadwal · Lapangin' };

export default function PindahPage(props: PageProps<'/booking/[id]/pindah'>) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[14px] bg-line/50" aria-hidden />}>
        <Move {...props} />
      </Suspense>
    </main>
  );
}

async function Move({ params, searchParams }: PageProps<'/booking/[id]/pindah'>) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [b, profile] = await Promise.all([getBooking(id), getCurrentProfile()]);
  if (!b || b.user_id !== profile?.id) redirect(`/booking/${id}`);

  const nowMs = await serverNow();
  const now = new Date(nowMs);
  const court = await getCourt(b.court_id);

  const back = (
    <Link href={`/booking/${b.id}`} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-ink-soft hover:text-ink">
      <ArrowLeft className="size-4" aria-hidden /> Detail booking
    </Link>
  );

  if (!court?.is_active || !canReschedule(b, nowMs)) {
    return (
      <>
        {back}
        <div className={`${panel} mt-2 p-6 text-center`}>
          <h1 className="text-xl font-bold text-ink">Booking ini tidak bisa dipindah</h1>
          <p className="mt-1 text-pretty text-ink-soft">
            {b.rescheduled_from
              ? 'Jadwalnya sudah pernah dipindah, dan tiap booking hanya bisa dipindah satu kali.'
              : !court?.is_active
                ? 'Lapangannya sedang tidak dibuka.'
                : `Hanya booking lunas yang bisa dipindah, paling lambat ${RESCHEDULE_HOURS_BEFORE} jam sebelum main.`}
          </p>
          <Link href={`/booking/${b.id}`} className={`${btnQuiet} mt-5`}>Kembali ke booking</Link>
        </div>
      </>
    );
  }

  const dates = bookableDates(now);
  const ownDate = wibDateString(new Date(b.start_at));
  const asked = typeof sp.tanggal === 'string' ? sp.tanggal : ownDate;
  const tanggal = dates.includes(asked) ? asked : defaultDate(now);
  const [taken, schedule] = await Promise.all([getTakenSlots(court.id, tanggal), getStaffSchedule(tanggal)]);
  const kinds = sortAddons(b.booking_staff).map((a) => a.kind);

  return (
    <>
      {back}
      <h1 className="mt-2 text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink">Pindah jadwal</h1>
      <p className="mt-1 text-pretty text-ink-soft">
        {court.name}. Pilih jam mulai yang baru; lama main dan harganya tetap. Tiap booking hanya bisa dipindah satu kali.
      </p>
      <MovePicker
        key={tanggal}
        booking={{ id: b.id, start_at: b.start_at, end_at: b.end_at }}
        kinds={kinds}
        dates={dates}
        tanggal={tanggal}
        today={wibDateString(now)}
        starts={rescheduleStarts({ date: tanggal, court, booking: b, kinds, taken, schedule, now })}
      />
    </>
  );
}
