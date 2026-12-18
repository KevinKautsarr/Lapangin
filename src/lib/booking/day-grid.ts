import type { BookingStatus } from '@/lib/types';
import { CLOSE_HOUR, OPEN_HOUR, wibHour, wibHourToDate } from './time';

export interface DayBlock<B> {
  booking: B;
  start: number;
  hours: number;
}

export interface FreeHour {
  hour: number;
  /** Jam ini sudah selesai, jadi tidak bisa diisi lagi. */
  past: boolean;
  /** Banyak jam kosong berurutan mulai dari jam ini. */
  run: number;
}

const HOUR_MS = 3_600_000;

/** Satu lapangan pada satu tanggal WIB: blok booking yang berlaku dan jam kosongnya. */
export function courtDay<B extends { start_at: string; end_at: string; status: BookingStatus }>(
  bookings: B[],
  date: string,
  now: number,
): { blocks: DayBlock<B>[]; free: FreeHour[] } {
  const blocks = bookings
    .filter((b) => b.status === 'lunas' || b.status === 'menunggu_bayar')
    .map((b) => ({
      booking: b,
      start: wibHour(new Date(b.start_at)),
      hours: Math.round((Date.parse(b.end_at) - Date.parse(b.start_at)) / HOUR_MS),
    }))
    .sort((x, y) => x.start - y.start);
  const taken = (h: number) => blocks.some((b) => h >= b.start && h < b.start + b.hours);

  const free: FreeHour[] = [];
  let run = 0;
  for (let hour = CLOSE_HOUR - 1; hour >= OPEN_HOUR; hour--) {
    run = taken(hour) ? 0 : run + 1;
    if (run > 0) free.unshift({ hour, run, past: wibHourToDate(date, hour).getTime() + HOUR_MS <= now });
  }
  return { blocks, free };
}
