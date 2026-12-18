import type { Court, TakenSlot } from '@/lib/types';
import { pricePerHour } from './pricing';
import { CLOSE_HOUR, MAX_HOURS, OPEN_HOUR, wibHourToDate } from './time';

export type SlotStatus = 'kosong' | 'terisi' | 'lewat';

export interface Slot {
  hour: number;
  startAt: Date;
  status: SlotStatus;
  price: number;
}

const HOUR_MS = 60 * 60 * 1000;

export function buildSlots(
  date: string,
  court: Pick<Court, 'price_day' | 'price_night'>,
  taken: TakenSlot[],
  now: Date,
): Slot[] {
  const ranges = taken.map((t) => [Date.parse(t.start_at), Date.parse(t.end_at)] as const);
  const slots: Slot[] = [];
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    const startAt = wibHourToDate(date, hour);
    const s = startAt.getTime();
    const e = s + HOUR_MS;
    let status: SlotStatus = 'kosong';
    if (s <= now.getTime()) status = 'lewat';
    else if (ranges.some(([a, b]) => s < b && a < e)) status = 'terisi';
    slots.push({ hour, startAt, status, price: pricePerHour(court, hour) });
  }
  return slots;
}

export interface Selection {
  start: number;
  hours: number;
}

/** Pilihan berikutnya setelah pengguna mengetuk jam `hour`. */
export function nextSelection(slots: Slot[], sel: Selection | null, hour: number): Selection | null {
  if (sel && hour >= sel.start && hour < sel.start + sel.hours) {
    if (hour === sel.start) return null;
    if (hour === sel.start + sel.hours - 1) return { start: sel.start, hours: sel.hours - 1 };
    return { start: sel.start, hours: hour - sel.start + 1 };
  }
  if (slots.find((s) => s.hour === hour)?.status !== 'kosong') return sel;
  if (sel && hour > sel.start && canExtend(slots, sel.start, hour - sel.start + 1)) {
    return { start: sel.start, hours: hour - sel.start + 1 };
  }
  return { start: hour, hours: 1 };
}

/** Pilihan awal dari tautan (mis. "pesan lagi"): jam berurutan terpanjang yang masih kosong, paling banyak `hours`. */
export function initialSelection(slots: Slot[], hour: number, hours: number): Selection | null {
  for (let h = hours; h >= 1; h--) {
    if (canExtend(slots, hour, h)) return { start: hour, hours: h };
  }
  return null;
}

export function canExtend(slots: Slot[], startHour: number, hours: number): boolean {
  if (hours < 1 || hours > MAX_HOURS || startHour + hours > CLOSE_HOUR) return false;
  for (let h = startHour; h < startHour + hours; h++) {
    if (slots.find((s) => s.hour === h)?.status !== 'kosong') return false;
  }
  return true;
}

/** Keadaan satu hari: ada jam kosong, penuh dipesan, atau sudah tutup (semua jam lewat). */
export function dayState(slots: Pick<Slot, 'status'>[]): 'buka' | 'penuh' | 'tutup' {
  if (slots.some((s) => s.status === 'kosong')) return 'buka';
  return slots.every((s) => s.status === 'lewat') ? 'tutup' : 'penuh';
}
