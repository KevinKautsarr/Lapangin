'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Ban, Clock, Plus } from 'lucide-react';
import { SERVICE_ICON } from '@/components/ServiceTag';
import { StatusBadge } from '@/components/StatusBadge';
import { btnQuiet } from '@/components/styles';
import { SERVICE_LABEL } from '@/lib/booking/addons';
import type { FreeHour } from '@/lib/booking/day-grid';
import { CLOSE_HOUR, OPEN_HOUR } from '@/lib/booking/time';
import { formatRupiah, jamLabel } from '@/lib/format';
import type { BookingStatus, ServiceKind } from '@/lib/types';
import { CancelButton } from './CancelButton';
import { FillForm } from './FillForm';
import { Sheet } from './Sheet';

export interface GridBlock {
  id: string;
  start: number;
  hours: number;
  name: string;
  status: BookingStatus;
  kind: 'online' | 'manual' | 'tutup';
  total: number;
  addons: { kind: ServiceKind; staff: string | null }[];
}

export interface GridCourt {
  id: string;
  name: string;
  isActive: boolean;
  priceDay: number;
  priceNight: number;
  blocks: GridBlock[];
  free: FreeHour[];
}

type Picked = { court: string; hour: number } | { block: string };

const HOURS = Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => OPEN_HOUR + i);
const rowOf = (hour: number) => hour - OPEN_HOUR + 2; // baris 1 = nama lapangan
const range = (start: number, hours: number) => `${jamLabel(start)}–${jamLabel(start + hours)}`;

/** Semua lapangan dalam satu hari: baris = jam, kolom = lapangan. Ketuk jam kosong untuk mengisi, ketuk blok untuk rinciannya. */
export function DayGrid({ courts, date, nowHour }: { courts: GridCourt[]; date: string; nowHour: number | null }) {
  const [picked, setPicked] = useState<Picked | null>(null);

  // Selalu diturunkan dari data terbaru: begitu jam terisi atau booking batal, panelnya tertutup sendiri.
  let panel: React.ReactNode = null;
  if (picked && 'block' in picked) {
    for (const c of courts) {
      const b = c.blocks.find((x) => x.id === picked.block);
      if (b) panel = <BlockDetail key={b.id} block={b} court={c.name} onClose={() => setPicked(null)} />;
    }
  } else if (picked) {
    const c = courts.find((x) => x.id === picked.court);
    const f = c?.free.find((x) => x.hour === picked.hour && !x.past);
    if (c && f) panel = <FillForm key={`${c.id}-${f.hour}`} court={c} date={date} slot={f} onClose={() => setPicked(null)} />;
  }

  return (
    <>
      {/* Sampai 3 lapangan muat di HP, jadi tidak perlu digeser dan nama lapangan bisa menempel di atas saat digulir. */}
      <div
        className={`rounded-[14px] border border-line bg-white ${
          courts.length > 3 ? 'overflow-x-auto overscroll-x-contain lg:overflow-clip' : 'overflow-clip'
        }`}
      >
        <div
          className="grid min-w-fit"
          style={{
            gridTemplateColumns: `52px repeat(${courts.length}, minmax(92px, 1fr))`,
            gridTemplateRows: `auto repeat(${HOURS.length}, 52px)`,
          }}
        >
          {HOURS.map((h) => (
            <div
              key={h}
              style={{ gridColumn: 1, gridRow: rowOf(h) }}
              className="sticky left-0 z-10 border-b border-line bg-white pt-1.5 text-center"
            >
              <span
                className={`tabular inline-block rounded-md px-1 text-xs font-semibold ${h === nowHour ? 'bg-primary-ink text-white' : 'text-ink-soft'}`}
              >
                {jamLabel(h)}
                {h === nowHour && <span className="sr-only"> (sekarang)</span>}
              </span>
            </div>
          ))}
          <div style={{ gridColumn: 1, gridRow: 1 }} className="sticky top-0 left-0 z-20 border-b border-line bg-white" />

          {courts.map((c, i) => (
            <section key={c.id} aria-labelledby={`c-${c.id}`} className="contents">
              <CourtHead court={c} column={i + 2} />
              {c.free.map((f) => {
                const place = { gridColumn: i + 2, gridRow: rowOf(f.hour) };
                const edge = 'border-b border-l border-line';
                return f.past || !c.isActive ? (
                  <div key={f.hour} style={place} className={`${edge} bg-page`} />
                ) : (
                  <button
                    key={f.hour}
                    type="button"
                    style={place}
                    onClick={() => setPicked({ court: c.id, hour: f.hour })}
                    aria-label={`Isi ${c.name} jam ${jamLabel(f.hour)}, kosong`}
                    className={`${edge} group grid place-items-center text-ink-mute/60 transition-colors duration-150 hover:bg-slot-free hover:text-primary-ink focus-visible:-outline-offset-2`}
                  >
                    <Plus className="size-4" aria-hidden />
                  </button>
                );
              })}
              {c.blocks.map((b) => (
                <div
                  key={b.id}
                  style={{ gridColumn: i + 2, gridRow: `${rowOf(b.start)} / span ${b.hours}` }}
                  className="min-w-0 border-b border-l border-line p-1"
                >
                  <Block block={b} court={c.name} onOpen={() => setPicked({ block: b.id })} />
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
      {panel}
    </>
  );
}

function CourtHead({ court, column }: { court: GridCourt; column: number }) {
  const [main, ...rest] = court.name.split(' – ');
  return (
    <h2 id={`c-${court.id}`} style={{ gridColumn: column, gridRow: 1 }} className="sticky top-0 z-10 min-w-0 border-b border-l border-line bg-white px-2.5 py-2.5">
      <span className="block text-sm leading-tight font-bold break-words text-ink">{main}</span>
      {rest.length > 0 && <span className="block text-xs font-medium text-ink-soft">{rest.join(' – ')}</span>}
      {!court.isActive && <span className="block text-xs font-semibold text-ink-soft">Nonaktif</span>}
    </h2>
  );
}

const TONE = {
  lunas: 'bg-slot-free text-slot-free-ink hover:bg-slot-free-hover',
  tunggu: 'bg-wait text-wait-ink hover:bg-wait/70',
  tutup: 'bg-slot-taken text-ink-soft hover:bg-slot-taken/70',
};

function Block({ block: b, court, onOpen }: { block: GridBlock; court: string; onOpen: () => void }) {
  const tone = b.kind === 'tutup' ? 'tutup' : b.status === 'menunggu_bayar' ? 'tunggu' : 'lunas';
  const state = tone === 'tutup' ? 'tutup' : tone === 'tunggu' ? 'menunggu bayar' : 'lunas';
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${court} ${range(b.start, b.hours)}, ${state}: ${b.name}`}
      className={`flex size-full min-w-0 flex-col items-start overflow-hidden rounded-lg px-2 py-1 text-left transition-colors duration-150 ${TONE[tone]}`}
    >
      <span className="block w-full truncate text-[13px] leading-[18px] font-bold">{b.name}</span>
      <span className="flex items-center gap-1 text-xs leading-[18px] font-medium">
        {tone === 'tunggu' && <Clock className="size-3 shrink-0" aria-hidden />}
        {tone === 'tutup' && <Ban className="size-3 shrink-0" aria-hidden />}
        {tone === 'tunggu' ? 'Menunggu' : tone === 'tutup' ? 'Tutup' : b.kind === 'manual' ? 'Manual' : `${b.hours} jam`}
        {b.addons.map((a) => {
          const Icon = SERVICE_ICON[a.kind];
          return <Icon key={a.kind} className="size-3 shrink-0" aria-hidden />;
        })}
      </span>
    </button>
  );
}

function BlockDetail({ block: b, court, onClose }: { block: GridBlock; court: string; onClose: () => void }) {
  const closed = b.kind === 'tutup';
  const time = range(b.start, b.hours);
  return (
    <Sheet title={b.name} subtitle={`${court} · ${time}`} onClose={onClose}>
      {!closed && (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={b.status} />
              {b.kind === 'manual' && <span className="text-sm text-ink-soft">Booking manual</span>}
            </span>
            <span className="tabular text-lg font-extrabold text-primary-dark">{formatRupiah(b.total)}</span>
          </div>
          {b.addons.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
              {b.addons.map((a) => {
                const Icon = SERVICE_ICON[a.kind];
                return (
                  <li key={a.kind} className="flex items-center gap-2">
                    <Icon className="size-4 shrink-0 text-ink-mute" aria-hidden />
                    {SERVICE_LABEL[a.kind]}: {a.staff ?? 'ditugaskan'}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {closed && <p className="text-sm text-ink-soft">Penyewa melihat jam ini sebagai terisi dan tidak bisa memesannya.</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        {!closed && <Link href={`/booking/${b.id}`} className={btnQuiet}>Lihat detail</Link>}
        <CancelButton id={b.id} label={`${court} ${time}`} kind={b.kind} />
      </div>
    </Sheet>
  );
}
