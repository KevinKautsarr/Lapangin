import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowLeft, CalendarClock, CalendarDays, CalendarPlus, CircleCheck, Clock, History, MapPin, Navigation, Repeat, User } from 'lucide-react';
import { expireStale, getBooking, sortAddons } from '@/lib/data';
import { SERVICE_LABEL, activeAddons } from '@/lib/booking/addons';
import { SERVICE_ICON } from '@/components/ServiceTag';
import { getCurrentProfile } from '@/lib/supabase/server';
import { serverNow } from '@/lib/clock';
import { pricePerHour } from '@/lib/booking/pricing';
import { wibDateString, wibHour, wibHourToDate } from '@/lib/booking/time';
import { RESCHEDULE_HOURS_BEFORE, canReschedule } from '@/lib/booking/reschedule';
import { repeatDate, repeatHref } from '@/lib/booking/repeat';
import { googleCalendarUrl } from '@/lib/calendar';
import { formatJam, formatRupiah, formatTanggal, jamLabel } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { btnQuiet, btnSolid, panel } from '@/components/styles';
import { directionsUrl, whatsappChatUrl } from '@/lib/venue';
import { receiptCode } from '@/lib/receipt';
import { WhatsAppIcon } from '@/components/BrandIcons';
import { ReceiptCard } from './ReceiptCard';
import { Countdown } from './Countdown';
import { BookingActions } from './BookingActions';

export default function BookingPage(props: PageProps<'/booking/[id]'>) {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[14px] bg-line/50" aria-hidden />}>
        <Detail {...props} />
      </Suspense>
    </main>
  );
}

async function Detail({ params, searchParams }: PageProps<'/booking/[id]'>) {
  await connection();
  const [{ id }, { pindah }] = await Promise.all([params, searchParams]);
  await expireStale();
  const [b, profile] = await Promise.all([getBooking(id), getCurrentProfile()]);

  if (!b) {
    return (
      <div className={`${panel} p-6 text-center`}>
        <h1 className="text-xl font-bold text-ink">Booking tidak ditemukan</h1>
        <p className="mt-1 text-ink-soft">Mungkin linknya salah, atau booking ini milik akun lain.</p>
        <Link href="/" className={`${btnQuiet} mt-5`}>Cari jadwal kosong</Link>
      </div>
    );
  }

  const start = new Date(b.start_at);
  const hours = Math.round((Date.parse(b.end_at) - start.getTime()) / 3_600_000);
  const firstHour = wibHour(start);
  const rows = b.courts
    ? Array.from({ length: hours }, (_, i) => ({ h: firstHour + i, p: pricePerHour(b.courts!, firstHour + i) }))
    : [];
  const addons = sortAddons(b.booking_staff);
  const addonSum = addons.reduce((s, a) => s + a.subtotal, 0);
  // Biaya tambahan tetap tampil sebagai rincian total; nama petugas hanya selama booking berlaku.
  const onDuty = activeAddons(b.status, addons);
  // Rincian per jam hanya tampil bila cocok dengan bagian lapangan dari total (harga bisa berubah sejak booking).
  const showRows = rows.length > 0 && rows.reduce((s, r) => s + r.p, 0) === b.total_price - addonSum;
  // Booking manual dicatat atas nama pengelola, tapi pengelola bukan pemainnya.
  const isOwner = profile?.id === b.user_id && (b.kind ?? 'online') === 'online';
  const now = await serverNow();
  const waiting = b.status === 'menunggu_bayar' && Date.parse(b.expires_at) > now;
  const upcoming = Date.parse(b.end_at) > now;
  // Pesan lagi: hari dan jam yang sama, minggu berikutnya yang masih bisa dipesan.
  const again =
    b.status === 'lunas' && isOwner
      ? {
          href: repeatHref({ court_id: b.court_id, start_at: b.start_at, end_at: b.end_at, kinds: addons.map((a) => a.kind) }, new Date(now)),
          date: repeatDate(start, new Date(now)),
        }
      : null;

  return (
    <>
      <Link href={isOwner ? '/booking-saya' : '/pengelola'} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {isOwner ? 'Booking saya' : 'Dasbor'}
      </Link>

      <div className="mt-2 flex items-start justify-between gap-3">
        <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink">
          {b.status === 'lunas' ? 'Booking lunas' : waiting ? 'Selesaikan pembayaran' : 'Detail booking'}
        </h1>
        <StatusBadge status={b.status} />
      </div>

      {waiting && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-[14px] bg-wait px-4 py-3 text-wait-ink">
          <p className="text-sm font-semibold">Jam ini ditahan untukmu selama</p>
          <p className="text-2xl font-extrabold"><Countdown until={b.expires_at} /></p>
        </div>
      )}

      {pindah === '1' && b.rescheduled_from && (
        <p role="status" className="mt-4 flex items-start gap-2 rounded-[14px] bg-slot-free px-4 py-3 text-sm font-semibold text-slot-free-ink">
          <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          Jadwal sudah dipindah. Kalau sudah dimasukkan ke kalender, tambahkan lagi dengan jam yang baru.
        </p>
      )}

      <section className={`${panel} mt-4`}>
        <dl className="divide-y divide-line">
          {b.kind === 'manual' && b.label && <Row icon={User} label="Pelanggan" value={b.label} />}
          <Row icon={MapPin} label="Lapangan" value={b.courts?.name ?? '—'} />
          <Row icon={CalendarDays} label="Tanggal" value={formatTanggal(b.start_at)} />
          <Row icon={Clock} label="Jam" value={`${formatJam(b.start_at)}–${formatJam(b.end_at)} · ${hours} jam`} />
          {b.rescheduled_from && (
            <Row icon={History} label="Dipindah" value={`Dari ${formatTanggal(b.rescheduled_from)}, ${formatJam(b.rescheduled_from)}`} />
          )}
        </dl>
        <div className="border-t border-line px-4 py-4">
          {(showRows || addons.length > 0) && (
            <ul className="mb-3 space-y-1.5 text-sm text-ink-soft">
              {showRows &&
                rows.map((r) => (
                  <li key={r.h} className="tabular flex justify-between">
                    <span>{jamLabel(r.h)}–{jamLabel(r.h + 1)}</span>
                    <span>{formatRupiah(r.p)}</span>
                  </li>
                ))}
              {addons.map((a) => {
                const Icon = SERVICE_ICON[a.kind];
                return (
                  <li key={a.kind} className="tabular flex justify-between gap-3 pt-1">
                    <span className="flex min-w-0 gap-2">
                      <Icon className="mt-0.5 size-4 shrink-0 text-ink-mute" aria-hidden />
                      <span className="min-w-0">
                        <span className="font-semibold text-ink">{SERVICE_LABEL[a.kind]}</span> · {hours} jam
                        <span className="block text-xs">
                          {onDuty.includes(a)
                            ? `Bertugas: ${a.staff?.name ?? 'ditugaskan pengelola'}`
                            : 'Staf sudah dilepas karena booking tidak berlaku'}
                        </span>
                      </span>
                    </span>
                    <span>{formatRupiah(a.subtotal)}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex items-baseline justify-between">
            <span className="font-bold text-ink">Total</span>
            <span className="tabular text-2xl font-extrabold text-primary-dark">{formatRupiah(b.total_price)}</span>
          </div>
        </div>
      </section>

      <div className="mt-5">
        {isOwner && waiting && (
          <>
            <BookingActions id={b.id} canPay />
            <p className="mt-3 text-center text-[13px] text-ink-mute">
              Ini projek demo: tombol bayar hanya simulasi, tidak ada uang yang ditarik.
            </p>
          </>
        )}
        {b.status === 'lunas' && isOwner && upcoming && (
          <p className="rounded-[14px] bg-slot-free px-4 py-3 text-sm font-medium text-slot-free-ink">
            Sampai ketemu di lapangan! Tunjukkan halaman ini ke petugas saat datang.
          </p>
        )}
        {isOwner && canReschedule(b, now) && (
          <div className="mt-3">
            <Link href={`/booking/${b.id}/pindah`} className={`${btnQuiet} w-full`}>
              <CalendarClock className="size-4 text-primary-ink" aria-hidden />
              Pindah jadwal
            </Link>
            <p className="mt-1.5 text-center text-[13px] text-ink-mute">
              Gratis, satu kali, paling lambat {RESCHEDULE_HOURS_BEFORE} jam sebelum main.
            </p>
          </div>
        )}
        {b.status === 'lunas' && isOwner && upcoming && (
          <section aria-labelledby="kalender-title" className="mt-3 rounded-[14px] border border-line bg-white p-4">
            <h2 id="kalender-title" className="flex items-center gap-2 text-sm font-bold text-ink">
              <CalendarPlus className="size-4 text-primary-ink" aria-hidden />
              Masukkan ke kalender
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-soft">Pilihan Apple / lainnya sudah berisi pengingat 2 jam sebelum main. Di Google, pengingat mengikuti pengaturan akunmu.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a href={googleCalendarUrl({ id: b.id, start_at: b.start_at, end_at: b.end_at, courtName: b.courts?.name ?? 'Lapangan' })} target="_blank" rel="noopener noreferrer" className={btnQuiet}>
                Google Kalender
              </a>
              <a href={`/booking/${b.id}/kalender`} download className={btnQuiet}>
                Apple / lainnya
              </a>
            </div>
          </section>
        )}
        {b.status === 'lunas' && isOwner && (
          <ReceiptCard
            data={{
              id: b.id,
              start_at: b.start_at,
              end_at: b.end_at,
              total_price: b.total_price,
              courtName: b.courts?.name ?? 'Lapangan',
              addons: addons.map((a) => ({ kind: a.kind, subtotal: a.subtotal })),
            }}
          />
        )}
        {(b.status === 'lunas' || waiting) && (
          <a
            href={directionsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btnQuiet} mt-3 w-full`}
          >
            <Navigation className="size-4 text-primary-ink" aria-hidden />
            Petunjuk arah ke lapangan
          </a>
        )}
        {again?.href && again.date && (
          <section aria-labelledby="lagi-title" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-3 rounded-[14px] border border-line bg-white p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slot-free text-primary-ink" aria-hidden>
              <Repeat className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="lagi-title" className="font-bold text-ink">Main lagi di jam yang sama?</h2>
              <p className="tabular text-sm text-ink-soft">
                {formatTanggal(wibHourToDate(again.date, firstHour))} · {jamLabel(firstHour)}–{jamLabel(firstHour + hours)}
              </p>
            </div>
            <Link href={again.href} className={`${btnSolid} w-full sm:w-auto`}>
              Pesan lagi
            </Link>
          </section>
        )}
        {isOwner && (
          <p className="mt-4 text-center text-sm text-ink-soft">
            Ada pertanyaan soal booking ini?{' '}
            <a
              href={whatsappChatUrl(`Halo, saya mau tanya soal booking ${receiptCode(b.id)}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-primary-ink underline underline-offset-2"
            >
              <WhatsAppIcon className="size-4 text-whatsapp" />
              Chat pengelola
            </a>
          </p>
        )}
        {(b.status === 'batal' || b.status === 'kedaluwarsa') && (
          <Link href={`/lapangan/${b.court_id}?tanggal=${wibDateString(start)}`} className={`${btnQuiet} w-full`}>
            Pilih jam lain
          </Link>
        )}
      </div>
    </>
  );
}

function Row({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Icon className="size-[18px] shrink-0 text-ink-mute" aria-hidden />
      <dt className="w-20 shrink-0 text-sm text-ink-soft">{label}</dt>
      <dd className="tabular min-w-0 font-semibold text-ink">{value}</dd>
    </div>
  );
}
