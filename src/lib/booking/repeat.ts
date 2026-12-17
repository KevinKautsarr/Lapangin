import type { ServiceKind } from '@/lib/types';
import { SERVICE_KINDS } from './addons';
import { MAX_DAYS_AHEAD, addDays, wibDateString, wibHour, wibHourToDate } from './time';

/**
 * Tanggal untuk "pesan lagi": hari yang sama (kelipatan 7 hari) terdekat setelah booking ini
 * yang jam mulainya belum lewat. null bila jatuh di luar jendela pemesanan 14 hari.
 */
export function repeatDate(startAt: Date, now: Date): string | null {
  const date = wibDateString(startAt);
  const hour = wibHour(startAt);
  const today = wibDateString(now);
  const lastDay = addDays(today, MAX_DAYS_AHEAD - 1);
  const daysAgo = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000);
  for (let k = Math.max(1, Math.floor(daysAgo / 7)); ; k++) {
    const d = addDays(date, 7 * k);
    if (d > lastDay) return null;
    if (wibHourToDate(d, hour).getTime() > now.getTime()) return d;
  }
}

export interface RepeatSource {
  court_id: string;
  start_at: string;
  end_at: string;
  kinds: ServiceKind[];
}

/** Tautan ke halaman lapangan dengan jam, durasi, dan layanan yang sama sudah terpilih. */
export function repeatHref(b: RepeatSource, now: Date): string | null {
  const start = new Date(b.start_at);
  const tanggal = repeatDate(start, now);
  if (!tanggal) return null;
  const hours = Math.round((Date.parse(b.end_at) - start.getTime()) / 3_600_000);
  const q = new URLSearchParams({ tanggal, jam: String(wibHour(start)), durasi: String(hours) });
  if (b.kinds.length > 0) q.set('layanan', b.kinds.join(','));
  return `/lapangan/${b.court_id}?${q.toString().replaceAll('%2C', ',')}`;
}

/** Layanan dari parameter URL; yang tidak dikenal dibuang. */
export function parseLayanan(v: string | string[] | undefined): ServiceKind[] {
  if (typeof v !== 'string') return [];
  const asked = v.split(',');
  return SERVICE_KINDS.filter((k) => asked.includes(k));
}
