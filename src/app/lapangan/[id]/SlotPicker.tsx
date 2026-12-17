'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Check, ChevronDown, CircleAlert, Loader2, Moon, Sun } from 'lucide-react';
import { SERVICE_ICON } from '@/components/ServiceTag';
import { PitchBackdrop } from '@/components/PitchBackdrop';
import { SERVICE_LABEL, addonSubtotal, isAvailable, offers, rejectedKind } from '@/lib/booking/addons';
import type { ServiceKind, StaffSlot } from '@/lib/types';
import { dayState, initialSelection, nextSelection, type Selection, type Slot, type SlotStatus } from '@/lib/booking/slots';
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
  /** Durasi dan layanan dari tautan "pesan lagi". */
  initialHours?: number;
  initialServices?: ServiceKind[];
  bookable: boolean;
  schedule: StaffSlot[];
}

export function SlotPicker({ court, dates, tanggal, today, slots, initialHour, initialHours = 1, initialServices = [], bookable, schedule }: Props) {
  const asSlots = useMemo<Slot[]>(
    () => slots.map((s) => ({ ...s, startAt: new Date(s.startAt) })),
    [slots],
  );
  const [initialSel] = useState<Selection | null>(() =>
    bookable && initialHour !== null ? initialSelection(asSlots, initialHour, initialHours) : null,
  );
  const [sel, setSel] = useState<Selection | null>(initialSel);
  // Jam yang diminta tautan tidak bisa dipilih utuh: beri tahu, jangan diam-diam memilih yang lain.
  const missed =
    bookable && initialHour !== null && (initialSel?.hours ?? 0) < initialHours
      ? {
          from: initialHour,
          to: initialHour + initialHours,
          kept: initialSel?.hours ?? 0,
          past: slots.find((s) => s.hour === initialHour)?.status === 'lewat',
        }
      : null;
  const [state, action, pending] = useActionState<BookingState, FormData>(createBooking, {});

  const [wanted, setWanted] = useState<ServiceKind[]>(initialServices);
  // Jam yang sudah lewat dilipat supaya jam kosong langsung terlihat, terutama di HP.
  const [showPast, setShowPast] = useState(false);

  // Kalah cepat atau layanan baru dinonaktifkan: lepas centangnya, lalu muat ulang jadwal staf.
  const router = useRouter();
  const rejected = rejectedKind(state.error);
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (rejected) setWanted((cur) => (rejected === 'semua' ? [] : cur.filter((k) => k !== rejected)));
  }
  useEffect(() => {
    if (rejected) router.refresh();
  }, [state, rejected, router]);

  const picked = sel ? slots.filter((s) => s.hour >= sel.start && s.hour < sel.start + sel.hours) : [];
  const courtTotal = picked.reduce((sum, s) => sum + s.price, 0);

  // Tambahan yang diminta tapi penuh di jam terpilih tidak ikut dipesan; diberi keterangan, bukan dilepas diam-diam.
  const serviceOffers = offers(schedule).map((o) => ({
    ...o,
    available: !!sel && isAvailable(schedule, o.kind, sel.start, sel.hours),
  }));
  const chosen = serviceOffers.filter((o) => o.available && wanted.includes(o.kind));
  const dropped = serviceOffers.filter((o) => !o.available && wanted.includes(o.kind));
  const addonTotal = sel ? chosen.reduce((sum, o) => sum + addonSubtotal(o.pricePerHour, sel.hours), 0) : 0;
  const total = courtTotal + addonTotal;
  const toggle = (kind: ServiceKind) =>
    setWanted((cur) => (cur.includes(kind) ? cur.filter((k) => k !== kind) : [...cur, kind]));
  const isSelected = (h: number) => !!sel && h >= sel.start && h < sel.start + sel.hours;

  const groups = [
    { key: 'siang', label: 'Siang', icon: Sun, price: court.price_day, items: slots.filter((s) => s.hour < NIGHT_START_HOUR) },
    { key: 'malam', label: 'Malam', icon: Moon, price: court.price_night, items: slots.filter((s) => s.hour >= NIGHT_START_HOUR) },
  ];
  const freeCount = slots.filter((s) => s.status === 'kosong').length;
  const past = slots.filter((s) => s.status === 'lewat');
  const visible = (items: SlotView[]) => (showPast ? items : items.filter((s) => s.status !== 'lewat'));
  const freePrices = slots.filter((s) => s.status === 'kosong').map((s) => s.price);
  const fromPrice = freePrices.length > 0 ? Math.min(...freePrices) : null;
  const nextDate = dates[dates.indexOf(tanggal) + 1];

  return (
    <div className={`flex flex-1 flex-col ${serviceOffers.length > 0 ? 'pb-60' : 'pb-36'} lg:pb-0`}>
      <nav aria-label="Pilih tanggal" className="border-b border-line bg-white">
        <ol className="mx-auto flex w-full max-w-6xl gap-1.5 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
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

      {/* Laptop: jadwal di kiri, ringkasan pesanan menempel di kanan. HP: ringkasan jadi bilah bawah. */}
      <div className="relative isolate flex-1 lg:pb-16">
      <PitchBackdrop />
      <div className="mx-auto w-full max-w-6xl px-4 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-10">
      <div className="min-w-0">
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm text-ink-soft">
            {freeCount > 0 ? (
              <>
                <strong className="font-bold text-ink">{freeCount} jam kosong</strong>. Ketuk jam mulai, lalu jam terakhir untuk main sampai 3 jam.
              </>
            ) : dayState(slots) === 'tutup' ? (
              <>
                <strong className="font-bold text-ink">Jam di tanggal ini sudah lewat semua.</strong>
                {nextDate && (
                  <>
                    {' '}
                    <Link href={`/lapangan/${court.id}?tanggal=${nextDate}`} scroll={false} className="font-semibold text-primary-ink underline">
                      Lihat besok
                    </Link>
                  </>
                )}
              </>
            ) : (
              <strong className="font-bold text-ink">Tidak ada jam kosong di tanggal ini.</strong>
            )}
          </p>
          <Legend />
        </div>

        {missed && (
          <p role="status" className="mt-4 flex items-start gap-2 rounded-xl bg-wait px-3.5 py-2.5 text-sm text-wait-ink">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {missed.kept > 0 ? (
                <>
                  Jam {jamLabel(missed.from + missed.kept)}–{jamLabel(missed.to)} sudah dipesan orang, jadi baru{' '}
                  <strong className="font-semibold">{missed.kept} jam</strong> yang terpilih. Tambah jam lain atau ganti tanggal.
                </>
              ) : (
                <>
                  Jam <strong className="font-semibold">{jamLabel(missed.from)}–{jamLabel(missed.to)}</strong> di tanggal ini{' '}
                  {missed.past ? 'sudah lewat' : 'sudah dipesan orang'}. Pilih jam lain atau ganti tanggal.
                </>
              )}
            </span>
          </p>
        )}

        {past.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPast((v) => !v)}
            aria-expanded={showPast}
            className="tabular mt-5 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-dashed border-line bg-white/75 px-3.5 text-left text-sm text-ink-soft transition-colors hover:border-ink-mute/50"
          >
            <span>
              <strong className="font-semibold text-ink">{past.length} jam sudah lewat</strong>{' '}
              {jamLabel(past[0].hour)}–{jamLabel(past[past.length - 1].hour + 1)}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-primary-ink">
              {showPast ? 'Sembunyikan' : 'Tampilkan'}
              <ChevronDown className={`size-4 transition-transform ${showPast ? 'rotate-180' : ''}`} aria-hidden />
            </span>
          </button>
        )}

        {groups.filter(({ items }) => visible(items).length > 0).map(({ key, label, icon: Icon, price, items }) => (
          <section key={key} aria-labelledby={`grup-${key}`} className="mt-6">
            <h2 id={`grup-${key}`} className="mb-2.5 flex items-baseline gap-2 text-[15px] font-bold text-ink">
              <Icon className="size-4 self-center text-ink-soft" aria-hidden />
              {label}
              <span className="text-sm font-medium text-ink-soft">{formatRupiah(price)}/jam</span>
            </h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {visible(items).map((s) => (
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
        data-bottom-bar
        aria-label="Ringkasan pesanan"
        className="bg-white max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:border-t max-lg:border-line max-lg:pb-[env(safe-area-inset-bottom)] max-lg:shadow-bar lg:sticky lg:top-6 lg:mt-5 lg:overflow-hidden lg:rounded-[14px] lg:border lg:border-line lg:shadow-panel"
      >
        <div className="hidden border-b border-line bg-page px-5 py-4 lg:block">
          <h2 className="font-bold text-ink">Pesananmu</h2>
          <p className="text-sm text-ink-soft">
            {court.name} · {tanggalLabel(tanggal, today)}
          </p>
        </div>
        <input type="hidden" name="court_id" value={court.id} />
        <input type="hidden" name="start_at" value={picked[0]?.startAt ?? ''} />
        <input type="hidden" name="hours" value={sel?.hours ?? 0} />
        {chosen.map((o) => (
          <input key={o.kind} type="hidden" name="services" value={o.kind} />
        ))}
        {sel && serviceOffers.length > 0 && (
          <div className="mx-auto w-full max-w-5xl px-4 pt-3 lg:max-w-none lg:px-5 lg:pt-4">
            <p className="mb-2 hidden text-sm font-semibold text-ink lg:block">
              Tambahan <span className="font-normal text-ink-soft">(opsional)</span>
            </p>
            <div role="group" aria-label="Tambahan, opsional" className="flex gap-2 lg:flex-col">
              {serviceOffers.map((o) => {
                const Icon = SERVICE_ICON[o.kind];
                const on = o.available && wanted.includes(o.kind);
                return (
                  <button
                    key={o.kind}
                    type="button"
                    aria-pressed={on}
                    disabled={!o.available || pending}
                    onClick={() => toggle(o.kind)}
                    className={`flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-3 text-left transition-colors duration-200 disabled:cursor-not-allowed sm:flex-none sm:pr-4 lg:w-full ${
                      on
                        ? 'border-primary-ink bg-slot-free text-slot-free-ink'
                        : o.available
                          ? 'border-line bg-white text-ink hover:border-primary-ink/50'
                          : 'border-line bg-page text-ink-mute'
                    }`}
                  >
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-md border ${
                        on ? 'border-primary-ink bg-primary-ink text-white' : 'border-line bg-white'
                      }`}
                      aria-hidden
                    >
                      {on ? <Check className="size-3.5" strokeWidth={3} /> : <Icon className="size-3.5" />}
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block text-sm font-bold">{SERVICE_LABEL[o.kind]}</span>
                      <span className={`tabular block text-xs ${o.available ? 'text-ink-soft' : ''}`}>
                        {o.available ? `+${formatRibu(o.pricePerHour)}/jam` : 'Penuh di jam ini'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {dropped.length > 0 && (
              <p className="mt-1.5 text-xs text-ink-soft" role="status">
                {dropped.map((o) => SERVICE_LABEL[o.kind]).join(' dan ')} penuh di jam ini, tidak ikut dipesan.
              </p>
            )}
          </div>
        )}
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 lg:max-w-none lg:flex-col lg:items-stretch lg:gap-4 lg:px-5 lg:py-5">
          {sel ? (
            <div key={`${sel.start}-${sel.hours}`} className="flex min-w-0 flex-col animate-[fade-up_.35s_var(--ease-out-expo)] motion-reduce:animate-none">
              <p className="tabular truncate text-[15px] font-bold text-ink max-lg:order-1">
                {jamLabel(sel.start)}–{jamLabel(sel.start + sel.hours)}
                <span className="font-medium text-ink-soft"> · {sel.hours} jam</span>
              </p>
              {chosen.length > 0 && (
                <p className="tabular truncate text-xs text-ink-soft max-lg:order-3 lg:hidden">
                  Lapangan {formatRibu(courtTotal)}
                  {chosen.map((o) => ` + ${SERVICE_LABEL[o.kind]} ${formatRibu(addonSubtotal(o.pricePerHour, sel.hours))}`).join('')}
                </p>
              )}
              <dl className="tabular mt-3 hidden space-y-1.5 border-t border-line pt-3 text-sm text-ink-soft lg:block">
                <div className="flex justify-between gap-3">
                  <dt>Lapangan · {sel.hours} jam</dt>
                  <dd>{formatRupiah(courtTotal)}</dd>
                </div>
                {chosen.map((o) => (
                  <div key={o.kind} className="flex justify-between gap-3">
                    <dt>{SERVICE_LABEL[o.kind]} · {sel.hours} jam</dt>
                    <dd>{formatRupiah(addonSubtotal(o.pricePerHour, sel.hours))}</dd>
                  </div>
                ))}
              </dl>
              <p
                className="tabular text-lg leading-tight font-extrabold text-primary-dark max-lg:order-2 lg:mt-3 lg:flex lg:items-baseline lg:justify-between lg:text-2xl"
                aria-live="polite"
              >
                <span className="hidden text-base font-bold text-ink lg:inline">Total</span>
                {formatRupiah(total)}
              </p>
            </div>
          ) : (
            <div className="text-sm text-ink-soft">
              {/* HP: bilah bawah selalu menunjukkan harga, bukan hanya "belum ada jam dipilih". */}
              {bookable && fromPrice !== null && (
                <p className="tabular lg:hidden">
                  <span className="text-ink-soft">Mulai </span>
                  <strong className="text-lg font-extrabold text-primary-dark">{formatRibu(fromPrice)}</strong>
                  <span className="text-ink-soft">/jam</span>
                </p>
              )}
              <p className={bookable && fromPrice !== null ? 'max-lg:text-xs' : ''}>
                {bookable ? (
                  <>
                    <span className="lg:hidden">{fromPrice !== null ? 'Ketuk jam kosong di jadwal untuk mulai.' : 'Belum ada jam dipilih.'}</span>
                    <span className="hidden lg:inline">Belum ada jam dipilih. Ketuk jam mulai di jadwal, lalu jam terakhir untuk main sampai 3 jam.</span>
                  </>
                ) : (
                  'Lapangan ini sedang tidak dibuka.'
                )}
              </p>
              {/* Laptop: panel kosong tetap berguna, berisi harga dan tambahan yang bisa dipilih nanti. */}
              <dl className="tabular mt-4 hidden space-y-2.5 border-t border-line pt-4 lg:block">
                {groups.map(({ key, label, icon: Icon, price, items }) => (
                  <div key={key} className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2">
                      <Icon className="size-4 text-ink-mute" aria-hidden />
                      {label}
                      <span className="text-ink-mute">
                        {items.length > 0 && `${jamLabel(items[0].hour)}–${jamLabel(items[items.length - 1].hour + 1)}`}
                      </span>
                    </dt>
                    <dd className="font-semibold text-ink">{formatRibu(price)}/jam</dd>
                  </div>
                ))}
                {offers(schedule).map((o) => {
                  const OIcon = SERVICE_ICON[o.kind];
                  return (
                    <div key={o.kind} className="flex items-center justify-between gap-3">
                      <dt className="flex items-center gap-2">
                        <OIcon className="size-4 text-ink-mute" aria-hidden />
                        {SERVICE_LABEL[o.kind]} <span className="text-ink-mute">opsional</span>
                      </dt>
                      <dd className="font-semibold text-ink">+{formatRibu(o.pricePerHour)}/jam</dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          )}
          {sel && (
            <button type="submit" disabled={pending} className={`${btnPrimary} shrink-0 lg:w-full`}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Booking sekarang
            </button>
          )}
        </div>
        {state.error && (
          <p role="alert" className="mx-auto mb-3 flex w-[calc(100%-2rem)] max-w-5xl items-start gap-2 rounded-xl bg-danger-bg lg:mx-5 lg:w-auto px-3 py-2 text-sm font-medium text-danger">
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
      </div>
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
        className={`${base} ${slot.status === 'terisi' ? 'bg-slot-taken text-ink-soft' : 'bg-white/75 text-ink-mute ring-1 ring-line ring-inset'}`}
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
      className={`${base} active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed ${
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

function tanggalLabel(date: string, today: string): string {
  const c = chipTanggal(date);
  return `${date === today ? 'Hari ini' : c.hari}, ${c.tgl} ${c.bln}`;
}
