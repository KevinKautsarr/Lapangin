export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 23;
export const NIGHT_START_HOUR = 17;
export const MAX_HOURS = 3;
export const MAX_DAYS_AHEAD = 14;
export const HOLD_MINUTES = 15;
export const WIB_OFFSET = '+07:00';

const HOUR_MS = 60 * 60 * 1000;
const WIB_MS = 7 * HOUR_MS;

/** Date yang komponen UTC-nya = jam dinding WIB. Hanya untuk dibaca. */
function shifted(d: Date): Date {
  return new Date(d.getTime() + WIB_MS);
}

/** Tanggal WIB "YYYY-MM-DD". */
export function wibDateString(d: Date): string {
  return shifted(d).toISOString().slice(0, 10);
}

/** Jam WIB (0–23) dari sebuah waktu. */
export function wibHour(d: Date): number {
  return shifted(d).getUTCHours();
}

/** `hour`:00 WIB pada tanggal WIB `date`. */
export function wibHourToDate(date: string, hour: number): Date {
  return new Date(`${date}T${String(hour).padStart(2, '0')}:00:00${WIB_OFFSET}`);
}

/** Tambah n hari ke tanggal "YYYY-MM-DD". */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 14 tanggal WIB yang bisa dipesan, mulai hari ini. */
export function bookableDates(now: Date): string[] {
  const today = wibDateString(now);
  return Array.from({ length: MAX_DAYS_AHEAD }, (_, i) => addDays(today, i));
}

/** Tanggal yang dibuka pertama kali: hari ini, atau besok bila slot terakhir (22.00) sudah lewat. */
export function defaultDate(now: Date): string {
  const today = wibDateString(now);
  return now.getTime() >= wibHourToDate(today, CLOSE_HOUR - 1).getTime() ? addDays(today, 1) : today;
}

/** null jika sah; selain itu pesan untuk pengguna. Aturan yang sama ditegakkan di create_booking. */
export function validateBooking(startAt: Date, hours: number, now: Date): string | null {
  if (!Number.isInteger(hours) || hours < 1 || hours > MAX_HOURS) return 'Durasi 1 sampai 3 jam';
  if (startAt.getTime() % HOUR_MS !== 0) return 'Booking harus mulai tepat di awal jam';
  const hour = wibHour(startAt);
  if (hour < OPEN_HOUR) return 'Lapangan buka mulai 08.00';
  if (hour + hours > CLOSE_HOUR) return 'Booking harus selesai paling lambat 23.00';
  if (startAt.getTime() <= now.getTime()) return 'Jam itu sudah lewat';
  const lastDay = addDays(wibDateString(now), MAX_DAYS_AHEAD - 1);
  if (wibDateString(startAt) > lastDay) return 'Booking paling jauh 14 hari ke depan';
  return null;
}
