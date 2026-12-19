import type { Booking, Court, ServiceKind, StaffSlot, TakenSlot } from '@/lib/types';
import { isAvailable } from './addons';
import { pricePerHour } from './pricing';
import { buildSlots } from './slots';
import { CLOSE_HOUR, OPEN_HOUR, wibDateString, wibHour } from './time';

/** Batas pindah jadwal; aturan yang sama ditegakkan di reschedule_booking. */
export const RESCHEDULE_HOURS_BEFORE = 3;

const HOUR_MS = 3_600_000;

type Movable = Pick<Booking, 'start_at' | 'end_at' | 'status' | 'kind' | 'rescheduled_from'>;

export function canReschedule(b: Movable, now: number): boolean {
  return (
    b.status === 'lunas' &&
    (b.kind ?? 'online') === 'online' &&
    !b.rescheduled_from &&
    Date.parse(b.start_at) - now >= RESCHEDULE_HOURS_BEFORE * HOUR_MS
  );
}

export type StartStatus = 'kosong' | 'sekarang' | 'terisi' | 'lewat' | 'harga' | 'petugas';

export interface StartOption {
  hour: number;
  status: StartStatus;
}

interface Input {
  date: string;
  court: Pick<Court, 'price_day' | 'price_night'>;
  booking: Pick<Booking, 'start_at' | 'end_at'>;
  /** Tambahan yang ikut dipindah. */
  kinds: ServiceKind[];
  taken: TakenSlot[];
  schedule: StaffSlot[];
  now: Date;
}

/** Semua jam mulai pada satu tanggal untuk durasi booking ini, beserta alasan bila tidak bisa dipilih. */
export function rescheduleStarts({ date, court, booking, kinds, taken, schedule, now }: Input): StartOption[] {
  const ownStart = Date.parse(booking.start_at);
  const hours = Math.round((Date.parse(booking.end_at) - ownStart) / HOUR_MS);
  const ownHour = wibHour(new Date(ownStart));
  const sameDay = wibDateString(new Date(ownStart)) === date;
  const range = (from: number) => Array.from({ length: hours }, (_, i) => from + i);
  const sum = (from: number) => range(from).reduce((t, h) => t + pricePerHour(court, h), 0);

  const slots = buildSlots(date, court, taken.filter((t) => Date.parse(t.start_at) !== ownStart), now);
  const status = new Map(slots.map((s) => [s.hour, s.status]));
  const staff = sameDay ? kinds.reduce((s, k) => releaseOwn(s, k, range(ownHour)), schedule) : schedule;

  return Array.from({ length: CLOSE_HOUR - hours - OPEN_HOUR + 1 }, (_, i) => OPEN_HOUR + i).map((hour) => {
    const at = range(hour).map((h) => status.get(h));
    const pick = (): StartStatus => {
      if (sameDay && hour === ownHour) return 'sekarang';
      if (at.includes('lewat')) return 'lewat';
      if (at.includes('terisi')) return 'terisi';
      if (sum(hour) !== sum(ownHour)) return 'harga';
      if (!kinds.every((k) => isAvailable(staff, k, hour, hours))) return 'petugas';
      return 'kosong';
    };
    return { hour, status: pick() };
  });
}

/**
 * Jadwal staf publik tidak menyebut siapa bertugas di booking mana. Jam booking sendiri dilepas
 * hanya bila pasti satu orang yang cocok; kalau ragu dibiarkan sibuk, karena database yang memutuskan.
 */
function releaseOwn(schedule: StaffSlot[], kind: ServiceKind, own: number[]): StaffSlot[] {
  const match = schedule.filter((s) => s.kind === kind && own.every((h) => s.busy_hours.includes(h)));
  if (match.length !== 1) return schedule;
  return schedule.map((s) => (s === match[0] ? { ...s, busy_hours: s.busy_hours.filter((h) => !own.includes(h)) } : s));
}
