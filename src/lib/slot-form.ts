import { CLOSE_HOUR, MAX_HOURS, OPEN_HOUR, wibHourToDate } from '@/lib/booking/time';

export const MAX_LABEL = 60;

export interface FillSlot {
  p_court_id: string;
  p_start_at: string;
  p_hours: number;
  p_kind: 'manual' | 'tutup';
  p_label: string | null;
}

/** Form pengelola untuk mengisi jam kosong: booking manual atau tutup jam. Aturan yang sama ditegakkan di admin_fill_slot. */
export function parseSlotForm(fd: FormData): { value: FillSlot } | { error: string } {
  const text = (k: string) => String(fd.get(k) ?? '').trim();
  const kind = text('kind');
  if (kind !== 'manual' && kind !== 'tutup') return { error: 'Pilih booking manual atau tutup jam.' };
  const label = text('label');
  if (kind === 'manual' && !label) return { error: 'Isi nama pelanggan.' };
  if (label.length > MAX_LABEL) return { error: `Paling panjang ${MAX_LABEL} karakter.` };

  const date = text('date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { error: 'Tanggal tidak dikenal.' };
  const hour = Number(text('hour'));
  const hours = Number(text('hours'));
  const max = kind === 'manual' ? MAX_HOURS : CLOSE_HOUR - OPEN_HOUR;
  if (!Number.isInteger(hours) || hours < 1 || hours > max) return { error: `Durasi 1 sampai ${max} jam.` };
  if (!Number.isInteger(hour) || hour < OPEN_HOUR || hour + hours > CLOSE_HOUR) return { error: 'Jam di luar jam buka.' };

  return {
    value: {
      p_court_id: text('court_id'),
      p_start_at: wibHourToDate(date, hour).toISOString(),
      p_hours: hours,
      p_kind: kind,
      p_label: label || null,
    },
  };
}
