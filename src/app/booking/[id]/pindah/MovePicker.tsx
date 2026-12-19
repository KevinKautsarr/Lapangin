'use client';

import { useActionState, useState } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { DateStrip } from '@/components/DateStrip';
import { FormMessage } from '@/components/FormMessage';
import { btnPrimary } from '@/components/styles';
import { SERVICE_LABEL } from '@/lib/booking/addons';
import type { StartOption, StartStatus } from '@/lib/booking/reschedule';
import { wibDateString, wibHour, wibHourToDate } from '@/lib/booking/time';
import { chipTanggal, jamLabel } from '@/lib/format';
import type { ServiceKind } from '@/lib/types';
import { rescheduleBooking, type ActionState } from '../../actions';

interface Props {
  booking: { id: string; start_at: string; end_at: string };
  kinds: ServiceKind[];
  dates: string[];
  tanggal: string;
  today: string;
  starts: StartOption[];
}

const REASON: Record<Exclude<StartStatus, 'kosong' | 'lewat'>, string> = {
  sekarang: 'Jadwal sekarang',
  terisi: 'Terisi',
  harga: 'Beda harga',
  petugas: 'Petugas penuh',
};

export function MovePicker({ booking, kinds, dates, tanggal, today, starts }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(rescheduleBooking, {});
  const [picked, setPicked] = useState<number | null>(null);

  const oldStart = new Date(booking.start_at);
  const hours = Math.round((Date.parse(booking.end_at) - oldStart.getTime()) / 3_600_000);
  const span = (h: number) => `${jamLabel(h)}–${jamLabel(h + hours)}`;
  const shown = starts.filter((s) => s.status !== 'lewat');
  const free = shown.filter((s) => s.status === 'kosong').length;

  return (
    <>
      <nav aria-label="Pilih tanggal" className="-mx-4 mt-4 sm:mx-0">
        <DateStrip dates={dates} tanggal={tanggal} today={today} path={`/booking/${booking.id}/pindah`} className="px-4 py-1 sm:px-0" />
      </nav>

      <p className="mt-5 text-sm text-ink-soft">
        {free > 0 ? (
          <><strong className="font-bold text-ink">{free} pilihan jam</strong> untuk main {hours} jam.</>
        ) : (
          <strong className="font-bold text-ink">Tidak ada jam yang cocok di tanggal ini. Coba tanggal lain.</strong>
        )}
      </p>

      <form action={action} className="mt-3">
        <input type="hidden" name="booking_id" value={booking.id} />
        <input type="hidden" name="start_at" value={picked !== null ? wibHourToDate(tanggal, picked).toISOString() : ''} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Jam mulai baru">
          {shown.map((s) => {
            const base = 'tabular relative flex min-h-16 flex-col items-start justify-center rounded-xl px-3 text-left';
            if (s.status !== 'kosong') {
              return (
                <div
                  key={s.hour}
                  className={`${base} ${s.status === 'sekarang' ? 'border border-primary-ink/40 bg-white text-ink' : 'bg-slot-taken text-ink-soft'}`}
                >
                  <span className="text-[15px] leading-tight font-bold">{span(s.hour)}</span>
                  <span className="text-xs font-semibold">{REASON[s.status as keyof typeof REASON]}</span>
                </div>
              );
            }
            const on = picked === s.hour;
            return (
              <button
                key={s.hour}
                type="button"
                aria-pressed={on}
                disabled={pending}
                onClick={() => setPicked(on ? null : s.hour)}
                className={`${base} transition-[background-color,color,transform] duration-200 active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed ${
                  on ? 'bg-primary-ink text-white' : 'bg-slot-free text-slot-free-ink hover:bg-slot-free-hover'
                }`}
              >
                <span className="text-[15px] leading-tight font-extrabold">{span(s.hour)}</span>
                <span className={`text-xs font-semibold ${on ? 'text-white' : 'text-slot-free-ink/75'}`}>{on ? 'Dipilih' : 'Kosong'}</span>
                {on && <Check className="absolute top-2 right-2 size-4" aria-hidden strokeWidth={3} />}
              </button>
            );
          })}
        </div>

        {/* Menempel di bawah layar supaya jadwal lama dan baru terlihat berdampingan sebelum dipindah. */}
        {(picked !== null || state.error) && (
          <div className="sticky bottom-3 z-10 mt-4 space-y-3 rounded-[14px] border border-line bg-white p-4 shadow-raised">
            {picked !== null && (
              <>
                <div className="tabular flex items-center gap-3 text-sm" aria-live="polite">
                  <div className="text-ink-soft">
                    <p>{dayShort(wibDateString(oldStart))}</p>
                    <p className="font-semibold line-through">{span(wibHour(oldStart))}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-ink-mute" aria-label="menjadi" />
                  <div className="text-ink">
                    <p>{dayShort(tanggal)}</p>
                    <p className="font-extrabold">{span(picked)}</p>
                  </div>
                </div>
                {kinds.length > 0 && (
                  <p className="text-[13px] text-ink-soft">
                    {kinds.map((k) => SERVICE_LABEL[k]).join(' dan ')} ikut dipindah; orangnya bisa berganti.
                  </p>
                )}
              </>
            )}
            {state.error && <FormMessage tone="error">{state.error}</FormMessage>}
            {picked !== null && (
              <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Pindahkan jadwal
              </button>
            )}
          </div>
        )}
      </form>
    </>
  );
}

function dayShort(date: string): string {
  const c = chipTanggal(date);
  return `${c.hari}, ${c.tgl} ${c.bln}`;
}
