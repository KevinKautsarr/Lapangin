'use client';

import { startTransition, useActionState, useState } from 'react';
import { CircleAlert, Loader2 } from 'lucide-react';
import { btnSolid, field, label } from '@/components/styles';
import type { FreeHour } from '@/lib/booking/day-grid';
import { pricePerHour } from '@/lib/booking/pricing';
import { MAX_HOURS } from '@/lib/booking/time';
import { formatRupiah, jamLabel } from '@/lib/format';
import { MAX_LABEL } from '@/lib/slot-form';
import { fillSlot, type FormState } from './actions';
import type { GridCourt } from './DayGrid';
import { Sheet } from './Sheet';

const KINDS = [
  { value: 'manual', label: 'Booking manual' },
  { value: 'tutup', label: 'Tutup jam' },
] as const;

export function FillForm({ court, date, slot, onClose }: { court: GridCourt; date: string; slot: FreeHour; onClose: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(fillSlot, {});
  const [kind, setKind] = useState<'manual' | 'tutup'>('manual');
  const [wanted, setWanted] = useState(1);
  const [text, setText] = useState({ manual: '', tutup: '' });
  const max = kind === 'manual' ? Math.min(MAX_HOURS, slot.run) : slot.run;
  const hours = Math.min(wanted, max);
  const prices = { price_day: court.priceDay, price_night: court.priceNight };
  const total = Array.from({ length: hours }, (_, i) => pricePerHour(prices, slot.hour + i)).reduce((a, b) => a + b, 0);

  return (
    <Sheet title={kind === 'manual' ? 'Isi jam kosong' : 'Tutup jam'} subtitle={`${court.name} · mulai ${jamLabel(slot.hour)}`} onClose={onClose}>
      <form
        // Bukan action={action}: React mengosongkan form setelah action, jadi pilihan di layar bisa beda dengan isinya.
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
        noValidate
      >
        <input type="hidden" name="court_id" value={court.id} />
        <input type="hidden" name="date" value={date} />
        <input type="hidden" name="hour" value={slot.hour} />

        <fieldset>
          <legend className="sr-only">Jenis</legend>
          <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-slot-taken/70 p-1">
            {KINDS.map((k) => (
              <label
                key={k.value}
                className="grid min-h-11 cursor-pointer place-items-center rounded-[10px] text-sm font-semibold text-ink-soft transition-colors has-checked:bg-white has-checked:text-ink has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-primary"
              >
                <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
                {k.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-4">
          <label htmlFor="slot-label" className={label}>
            {kind === 'manual' ? 'Nama pelanggan' : <>Alasan <span className="font-normal text-ink-mute">(opsional)</span></>}
          </label>
          <input
            id="slot-label"
            name="label"
            value={text[kind]}
            onChange={(e) => setText({ ...text, [kind]: e.target.value })}
            maxLength={MAX_LABEL}
            autoComplete="off"
            className={field}
            placeholder={kind === 'manual' ? 'Budi' : 'Perawatan lantai'}
          />
        </div>

        <div className="mt-4">
          <label htmlFor="slot-hours" className={label}>Sampai jam</label>
          <select id="slot-hours" name="hours" value={hours} onChange={(e) => setWanted(Number(e.target.value))} className={`${field} tabular`}>
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{jamLabel(slot.hour + n)} ({n} jam)</option>
            ))}
          </select>
        </div>

        {state.error && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {state.error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="min-w-0 text-sm text-ink-soft">
            {kind === 'manual' ? (
              <>
                <span className="tabular block text-lg leading-tight font-extrabold text-primary-dark">{formatRupiah(total)}</span>
                Dicatat lunas
              </>
            ) : (
              'Penyewa tidak bisa memesan jam ini.'
            )}
          </p>
          <button type="submit" disabled={pending} className={`${btnSolid} min-h-12 shrink-0`}>
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {kind === 'manual' ? 'Simpan booking' : 'Tutup jam'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
