'use client';

import { useActionState, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, CircleAlert, Loader2, Moon, Sun } from 'lucide-react';
import { nextSelection, type Selection, type Slot, type SlotStatus } from '@/lib/booking/slots';
import { NIGHT_START_HOUR } from '@/lib/booking/time';
import { chipTanggal, formatRibu, formatRupiah, jamLabel } from '@/lib/format';
import { btnPrimary } from '@/components/styles';
import { createBooking, type BookingState } from '../actions';

export interface SlotView {
  hour: number;
  status: SlotStatus;
  price: number;
  startAt: string;
}

interface Props {
  court: { id: string; name: string; price_day: number; price_night: number };
  dates: string[];
  tanggal: string;
  today: string;
  slots: SlotView[];
  initialHour: number | null;
  bookable: boolean;
}

export function SlotPicker({ court, dates, tanggal, today, slots, initialHour, bookable }: Props) {
  const asSlots = useMemo<Slot[]>(
    () => slots.map((s) => ({ ...s, startAt: new Date(s.startAt) })),
    [slots],
  );
  const [sel, setSel] = useState<Selection | null>(() =>
    bookable && initialHour !== null ? nextSelection(asSlots, null, initialHour) : null,
  );
  const [state, action, pending] = useActionState<BookingState, FormData>(createBooking, {});

  const picked = sel ? slots.filter((s) => s.hour >= sel.start && s.hour < sel.start + sel.hours) : [];
  const total = picked.reduce((sum, s) => sum + s.price, 0);
  const isSelected = (h: number) => !!sel && h >= sel.start && h < sel.start + sel.hours;

  const groups = [
    { key: 'siang', label: 'Siang', icon: Sun, price: court.price_day, items: slots.filter((s) => s.hour < NIGHT_START_HOUR) },
    { key: 'malam', label: 'Malam', icon: Moon, price: court.price_night, items: slots.filter((s) => s.hour >= NIGHT_START_HOUR) },
  ];
  const freeCount = slots.filter((s) => s.status === 'kosong').length;

  return (
    <div className="pb-36">
      <nav aria-label="Pilih tanggal" className="border-b border-line bg-white">
        <ol className="mx-auto flex w-full max-w-5xl gap-1.5 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          {dates.map((d) => {
            const c = chipTanggal(d);
            const active = d === tanggal;
            return (
              <li key={d}>
                <Link
                  href={`/lapangan/${court.id}?tanggal=${d}`}
                  scroll={false}
                  aria-current={active ? 'date' : undefined}
                  className={`flex w-14 flex-col items-center rounded-xl border py-1.5 transition-colors ${
                    active
                      ? 'border-primary-dark bg-primary-dark text-white'
                      : 'border-line bg-white text-ink hover:border-primary/50'
                  }`}
                >
                  <span className={`text-xs font-semibold ${active ? 'text-white/75' : 'text-ink-mute'}`}>
                    {d === today ? 'Hari ini' : c.hari}
                  </span>
                  <span className="tabular text-lg leading-tight font-extrabold">{c.tgl}</span>
                  <span className={`text-[11px] font-medium ${active ? 'text-white/75' : 'text-ink-mute'}`}>{c.bln}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mx-auto w-full max-w-5xl px-4">
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm text-ink-soft">
            {freeCount > 0 ? (
              <>
                <strong className="font-bold text-ink">{freeCount} jam kosong</strong>. Ketuk jam mulai, lalu jam terakhir untuk main sampai 3 jam.
              </>
            ) : (
              <strong className="font-bold text-ink">Tidak ada jam kosong di tanggal ini.</strong>
            )}
          </p>
          <Legend />
        </div>

        {groups.map(({ key, label, icon: Icon, price, items }) => (
          <section key={key} aria-labelledby={`grup-${key}`} className="mt-6">
            <h2 id={`grup-${key}`} className="mb-2.5 flex items-baseline gap-2 text-[15px] font-bold text-ink">
              <Icon className="size-4 self-center text-ink-soft" aria-hidden />
              {label}
              <span className="text-sm font-medium text-ink-soft">{formatRupiah(price)}/jam</span>
            </h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
              {items.map((s) => (
                <SlotTile
                  key={s.hour}
                  slot={s}
                  selected={isSelected(s.hour)}
                  disabled={!bookable || pending}
                  onTap={() => setSel((cur) => nextSelection(asSlots, cur, s.hour))}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <form
        action={action}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-12px_rgb(15_23_42/0.25)]"
      >
        <input type="hidden" name="court_id" value={court.id} />
        <input type="hidden" name="start_at" value={picked[0]?.startAt ?? ''} />
        <input type="hidden" name="hours" value={sel?.hours ?? 0} />
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          {sel ? (
            <div key={`${sel.start}-${sel.hours}`} className="min-w-0 animate-[fade-up_.35s_var(--ease-out-expo)]">
              <p className="tabular truncate text-[15px] font-bold text-ink">
                {jamLabel(sel.start)}–{jamLabel(sel.start + sel.hours)}
                <span className="font-medium text-ink-soft"> · {sel.hours} jam</span>
              </p>
              <p className="tabular text-lg leading-tight font-extrabold text-primary-dark">{formatRupiah(total)}</p>
            </div>
          ) : (
            <p className="text-sm text-ink-soft">
              {bookable ? 'Belum ada jam dipilih.' : 'Lapangan ini sedang tidak dibuka.'}
            </p>
          )}
          {sel && (
            <button type="submit" disabled={pending} className={`${btnPrimary} shrink-0`}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Booking sekarang
            </button>
          )}
        </div>
        {state.error && (
          <p role="alert" className="mx-auto mb-3 flex w-[calc(100%-2rem)] max-w-5xl items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm font-medium text-danger">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {state.error}{' '}
              <Link href={`/lapangan/${court.id}?tanggal=${tanggal}`} className="underline" scroll={false}>
                Muat ulang jadwal
              </Link>
            </span>
          </p>
        )}
      </form>
    </div>
  );
}

function SlotTile({ slot, selected, disabled, onTap }: { slot: SlotView; selected: boolean; disabled: boolean; onTap: () => void }) {
  const base = 'tabular relative flex min-h-16 flex-col items-start justify-center rounded-xl px-3 text-left transition-[background-color,color,transform] duration-200';
  const time = <span className="text-[17px] leading-tight font-extrabold">{jamLabel(slot.hour)}</span>;

  if (slot.status !== 'kosong') {
    const label = slot.status === 'terisi' ? 'Terisi' : 'Lewat';
    return (
      <div
        className={`${base} ${slot.status === 'terisi' ? 'bg-slot-taken text-ink-soft' : 'bg-transparent text-ink-mute ring-1 ring-line ring-inset'}`}
        aria-label={`${jamLabel(slot.hour)}, ${label.toLowerCase()}`}
      >
        <span className={`text-[17px] leading-tight font-extrabold ${slot.status === 'terisi' ? 'line-through decoration-2' : ''}`}>
          {jamLabel(slot.hour)}
        </span>
        <span className="text-xs font-semibold">{label}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onTap}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${jamLabel(slot.hour)}, kosong, ${formatRupiah(slot.price)}`}
      className={`${base} active:scale-[0.97] disabled:cursor-not-allowed ${
        selected ? 'bg-primary-ink text-white' : 'bg-slot-free text-slot-free-ink hover:bg-slot-free-hover'
      }`}
    >
      {time}
      <span className={`text-xs font-semibold ${selected ? 'text-white' : 'text-slot-free-ink/75'}`}>{formatRibu(slot.price)}</span>
      {selected && <Check className="absolute top-2 right-2 size-4" aria-hidden strokeWidth={3} />}
    </button>
  );
}

function Legend() {
  const item = 'inline-flex items-center gap-1.5';
  const sw = 'inline-block size-3 rounded-[4px]';
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-ink-soft" aria-label="Keterangan warna">
      <li className={item}><span className={`${sw} bg-slot-free`} />Kosong</li>
      <li className={item}><span className={`${sw} bg-primary-ink`} />Dipilih</li>
      <li className={item}><span className={`${sw} bg-slot-taken`} />Terisi</li>
    </ul>
  );
}
