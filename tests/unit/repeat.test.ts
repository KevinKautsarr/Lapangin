import { describe, expect, it } from 'vitest';
import { parseLayanan, repeatDate, repeatHref } from '@/lib/booking/repeat';
import { initialSelection, type Slot } from '@/lib/booking/slots';

const now = new Date('2026-12-17T10:00:00+07:00');

describe('pesan lagi', () => {
  it('booking yang akan datang diulang di hari yang sama minggu berikutnya', () => {
    expect(repeatDate(new Date('2026-12-17T16:00:00+07:00'), now)).toBe('2026-12-24');
  });
  it('booking lama diulang di hari yang sama terdekat yang jamnya belum lewat', () => {
    expect(repeatDate(new Date('2026-12-10T19:00:00+07:00'), now)).toBe('2026-12-17');
    expect(repeatDate(new Date('2026-12-10T08:00:00+07:00'), now)).toBe('2026-12-24');
    expect(repeatDate(new Date('2026-11-05T19:00:00+07:00'), now)).toBe('2026-12-17');
  });
  it('tidak ada tanggal bila di luar 14 hari pemesanan', () => {
    expect(repeatDate(new Date('2026-12-25T19:00:00+07:00'), now)).toBeNull();
  });
  it('tautan membawa lapangan, tanggal, jam, durasi, dan layanan', () => {
    const href = repeatHref(
      { court_id: 'c1', start_at: '2026-12-17T12:00:00.000Z', end_at: '2026-12-17T14:00:00.000Z', kinds: ['wasit'] },
      now,
    );
    expect(href).toBe('/lapangan/c1?tanggal=2026-12-24&jam=19&durasi=2&layanan=wasit');
  });
  it('layanan dari URL hanya yang dikenal', () => {
    expect(parseLayanan('wasit,sulap,fotografer')).toEqual(['wasit', 'fotografer']);
    expect(parseLayanan(undefined)).toEqual([]);
  });
});

describe('pilihan awal', () => {
  const slot = (hour: number, status: Slot['status'] = 'kosong'): Slot => ({ hour, status, price: 100000, startAt: new Date(0) });
  const slots = [slot(18), slot(19), slot(20), slot(21, 'terisi')];
  it('memilih seluruh durasi bila semua jam kosong', () => {
    expect(initialSelection(slots, 19, 2)).toEqual({ start: 19, hours: 2 });
  });
  it('memilih jam berurutan terpanjang yang masih kosong', () => {
    expect(initialSelection(slots, 19, 3)).toEqual({ start: 19, hours: 2 });
  });
  it('turun ke 1 jam bila jam berikutnya terisi', () => {
    expect(initialSelection(slots, 20, 2)).toEqual({ start: 20, hours: 1 });
  });
  it('kosong bila jam mulai sudah terisi', () => {
    expect(initialSelection(slots, 21, 1)).toBeNull();
  });
});
