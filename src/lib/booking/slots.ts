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

export function canExtend(slots: Slot[], startHour: number, hours: number): boolean {
  if (hours < 1 || hours > MAX_HOURS || startHour + hours > CLOSE_HOUR) return false;
  for (let h = startHour; h < startHour + hours; h++) {
    if (slots.find((s) => s.hour === h)?.status !== 'kosong') return false;
  }
  return true;
}
