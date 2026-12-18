import { describe, expect, it } from 'vitest';
import { parseSlotForm } from '@/lib/slot-form';

const base = { court_id: 'a0000000-0000-4000-8000-00000000000a', date: '2026-12-18', hour: '19', hours: '2', kind: 'manual', label: ' Budi ' };
const form = (over: Record<string, string> = {}) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ ...base, ...over })) fd.set(k, v);
  return fd;
};

describe('form isi jam', () => {
  it('booking manual yang sah', () => {
    expect(parseSlotForm(form())).toEqual({
      value: { p_court_id: base.court_id, p_start_at: '2026-12-18T12:00:00.000Z', p_hours: 2, p_kind: 'manual', p_label: 'Budi' },
    });
  });
  it('booking manual wajib bernama dan paling lama 3 jam', () => {
    expect(parseSlotForm(form({ label: ' ' }))).toEqual({ error: 'Isi nama pelanggan.' });
    expect(parseSlotForm(form({ hours: '4' }))).toEqual({ error: 'Durasi 1 sampai 3 jam.' });
  });
  it('tutup jam boleh tanpa alasan dan sampai seharian', () => {
    const r = parseSlotForm(form({ kind: 'tutup', label: '', hour: '8', hours: '15' }));
    expect('value' in r && [r.value.p_kind, r.value.p_hours, r.value.p_label]).toEqual(['tutup', 15, null]);
  });
  it('menolak jam di luar jam buka, jenis asing, dan teks terlalu panjang', () => {
    expect(parseSlotForm(form({ hour: '22' }))).toEqual({ error: 'Jam di luar jam buka.' });
    expect(parseSlotForm(form({ kind: 'gratis' }))).toEqual({ error: 'Pilih booking manual atau tutup jam.' });
    expect(parseSlotForm(form({ label: 'x'.repeat(61) }))).toEqual({ error: 'Paling panjang 60 karakter.' });
    expect(parseSlotForm(form({ date: 'besok' }))).toEqual({ error: 'Tanggal tidak dikenal.' });
  });
});
