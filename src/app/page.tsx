import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { CalendarDays, ChevronRight, CircleCheck, Clock, Moon, Sun, Timer } from 'lucide-react';
import { getActiveCourts, getTakenSlots } from '@/lib/data';
import { buildSlots } from '@/lib/booking/slots';
import { addDays, defaultDate, wibDateString, wibHourToDate } from '@/lib/booking/time';
import { formatRibu, formatTanggal, jamLabel } from '@/lib/format';
import { CourtLines } from '@/components/CourtLines';
import { FacilitiesSection } from '@/components/FacilitiesSection';
import { LocationSection } from '@/components/LocationSection';
import { courtPhoto } from '@/lib/court-photos';

export default function Beranda({ searchParams }: PageProps<'/'>) {
  return (
    <main className="flex-1">
      <Suspense fallback={null}>
        <PasswordSaved searchParams={searchParams} />
      </Suspense>
      <section className="relative overflow-hidden bg-primary-dark text-white">
        <CourtLines className="pointer-events-none absolute inset-x-0 -bottom-24 mx-auto h-[320px] w-[min(900px,180%)] -translate-x-0 text-white/[0.08] max-sm:left-1/2 max-sm:-translate-x-1/2" />
        <div className="relative mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:pt-12 sm:pb-24 lg:pt-14 lg:pb-28 xl:flex xl:items-end xl:justify-between xl:gap-10">
          <div>
            <h1 className="text-[34px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl lg:text-[56px]">
              Mau main jam berapa?
            </h1>
            <Suspense fallback={<p className="mt-3 h-6 text-white/70 sm:mt-4" />}>
              <Today />
            </Suspense>
          </div>
          {/* Aturan main, ringkas: di layar lebar mengisi sisi kanan hero, di HP dan laptop kecil disembunyikan supaya jadwal cepat terlihat. */}
          <ul className="mt-6 hidden shrink-0 gap-x-8 gap-y-3 text-sm text-white/80 xl:mt-0 xl:grid xl:grid-cols-[auto_auto]">
            <Fact icon={Clock}>Buka 08.00–23.00 WIB</Fact>
            <Fact icon={Moon}>Harga malam mulai 17.00</Fact>
            <Fact icon={CalendarDays}>Pesan sampai 14 hari ke depan</Fact>
            <Fact icon={Timer}>Jam ditahan 15 menit sampai dibayar</Fact>
          </ul>
        </div>
      </section>

      <section aria-labelledby="lapangan-title" className="relative mx-auto -mt-10 w-full max-w-6xl px-4 pb-16 sm:-mt-14 lg:-mt-16 lg:pb-20">
        <h2 id="lapangan-title" className="sr-only">Lapangan dan jam kosong</h2>
        <Suspense fallback={<CourtListSkeleton />}>
          <CourtList />
        </Suspense>
      </section>

      <FacilitiesSection />

      <LocationSection />
    </main>
  );
}

/** Konfirmasi setelah membuat kata sandi baru dari tautan email. */
async function PasswordSaved({ searchParams }: Pick<PageProps<'/'>, 'searchParams'>) {
  const { sandi } = await searchParams;
  if (sandi !== 'baru') return null;
  return (
    <div role="status" className="bg-slot-free text-slot-free-ink">
      <p className="mx-auto flex w-full max-w-6xl items-start gap-2 px-4 py-3 text-sm font-semibold">
        <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        Kata sandi baru tersimpan. Kamu sudah masuk.
      </p>
    </div>
  );
}

/** Hari yang ditampilkan beranda: hari ini, atau besok setelah slot terakhir (22.00) lewat. */
function shownDay(now: Date) {
  const day = defaultDate(now);
  return { day, when: day === wibDateString(now) ? 'hari ini' : 'besok' };
}

async function Today() {
  await connection();
  const { day, when } = shownDay(new Date());
  return (
    <p className="mt-3 text-[15px] text-white/75 sm:mt-4">
      Jam kosong {when}, {formatTanggal(wibHourToDate(day, 12))}. Ketuk jamnya untuk pesan.
    </p>
  );
}

async function CourtList() {
  await connection();
  const now = new Date();
  const { day, when } = shownDay(now);
  const courts = await getActiveCourts();
  const boards = await Promise.all(
    courts.map(async (court) => {
      const slots = buildSlots(day, court, await getTakenSlots(court.id, day), now);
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
    <ul className="space-y-3 lg:grid lg:grid-cols-3 lg:gap-5 lg:space-y-0">
      {boards.map(({ court, free }, i) => {
        const photo = courtPhoto(court.id);
        const status = free.length > 0 ? `${free.length} jam kosong ${when}` : `Penuh ${when}`;
        return (
        <li
          key={court.id}
          className="overflow-hidden rounded-[14px] border border-line bg-white shadow-card sm:flex lg:flex-col"
        >
          {photo && (
            <Link
              href={`/lapangan/${court.id}`}
              tabIndex={-1}
              aria-hidden
              className="group relative block aspect-[5/2] overflow-hidden bg-primary-dark sm:aspect-auto sm:w-56 sm:shrink-0 lg:aspect-[16/10] lg:w-full"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1024px) 384px, (min-width: 640px) 224px, 100vw"
                className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
                preload={i === 0}
              />
              {/* Status hari itu langsung di foto, seperti lencana di kartu penginapan. */}
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-ink shadow-card">
                <span className={`size-2 rounded-full ${free.length > 0 ? 'bg-primary' : 'bg-ink-mute'}`} />
                {status}
              </span>
            </Link>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
            <div className="min-w-0">
              <h3 className="text-[17px] leading-snug font-bold text-ink lg:text-lg">{court.name}</h3>
              <p className="tabular mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
                <span className="inline-flex items-center gap-1">
                  <Sun className="size-3.5" aria-label="Siang" />
                  <span><strong className="font-bold text-ink">{formatRibu(court.price_day)}</strong>/jam</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Moon className="size-3.5" aria-label="Malam" />
                  <span><strong className="font-bold text-ink">{formatRibu(court.price_night)}</strong>/jam</span>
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
            <div className="mt-3 px-4 pb-4 sm:px-5 sm:pb-5">
              {!photo && <p className="mb-2 text-[13px] font-semibold text-ink-soft">{status}</p>}
              {/* HP: geser ke samping. Laptop/tablet: semua jam terlihat tanpa perlu menggeser. */}
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 lg:grid lg:grid-cols-4">
                {free.map((s) => (
                  <Link
                    key={s.hour}
                    href={`/lapangan/${court.id}?tanggal=${day}&jam=${s.hour}`}
                    aria-label={`Pesan ${court.name} jam ${jamLabel(s.hour)}`}
                    className="tabular flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-slot-free px-3.5 text-[15px] font-bold text-slot-free-ink transition-colors hover:bg-primary-ink hover:text-white"
                  >
                    {jamLabel(s.hour)}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-3 px-4 pb-4 text-sm text-ink-soft sm:px-5 sm:pb-5">
              Penuh untuk {when}.{' '}
              <Link href={`/lapangan/${court.id}?tanggal=${addDays(day, 1)}`} className="font-semibold text-primary-ink underline">
                {when === 'hari ini' ? 'Lihat besok' : 'Lihat lusa'}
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
    <ul className="space-y-3 lg:grid lg:grid-cols-3 lg:gap-5 lg:space-y-0" aria-hidden>
      {[0, 1, 2].map((i) => (
        <li key={i} className="h-[280px] animate-pulse rounded-[14px] border border-line bg-white sm:h-[132px] lg:h-[470px]" />
      ))}
    </ul>
  );
}

function Fact({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <Icon className="size-4 shrink-0 text-lime" aria-hidden />
      {children}
    </li>
  );
}
