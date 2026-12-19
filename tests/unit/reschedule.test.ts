import { describe, expect, it } from 'vitest';
import { canReschedule, rescheduleStarts } from '@/lib/booking/reschedule';
import { wibHourToDate } from '@/lib/booking/time';
import type { StaffSlot } from '@/lib/types';

const DATE = '2026-12-25';
const at = (h: number, d = DATE) => wibHourToDate(d, h).toISOString();
const now = wibHourToDate('2026-12-20', 12);
const court = { price_day: 100000, price_night: 150000 };
const booking = { start_at: at(10), end_at: at(12), status: 'lunas' as const, kind: 'online' as const, rescheduled_from: null };
const run = (over: Partial<Parameters<typeof rescheduleStarts>[0]> = {}) =>
  Object.fromEntries(
    rescheduleStarts({ date: DATE, court, booking, kinds: [], taken: [{ start_at: at(10), end_at: at(12) }], schedule: [], now, ...over }).map(
      (s) => [s.hour, s.status],
    ),
  );

describe('canReschedule', () => {
  it('booking lunas yang masih lama boleh dipindah', () => {
    expect(canReschedule(booking, now.getTime())).toBe(true);
  });
  it('batasnya 3 jam sebelum main', () => {
    expect(canReschedule(booking, wibHourToDate(DATE, 7).getTime())).toBe(true);
    expect(canReschedule(booking, wibHourToDate(DATE, 7).getTime() + 1)).toBe(false);
  });
  it('tidak untuk yang belum lunas, sudah pernah dipindah, atau booking manual', () => {
    expect(canReschedule({ ...booking, status: 'menunggu_bayar' }, now.getTime())).toBe(false);
    expect(canReschedule({ ...booking, rescheduled_from: at(9) }, now.getTime())).toBe(false);
    expect(canReschedule({ ...booking, kind: 'manual' }, now.getTime())).toBe(false);
  });
});

describe('rescheduleStarts', () => {
  it('jam sendiri tidak dianggap terisi, jadwal sekarang ditandai', () => {
    const s = run();
    expect(s[9]).toBe('kosong');
    expect(s[10]).toBe('sekarang');
    expect(s[11]).toBe('kosong');
  });
  it('seluruh durasi harus kosong', () => {
    const s = run({ taken: [{ start_at: at(10), end_at: at(12) }, { start_at: at(14), end_at: at(15) }] });
    expect([s[12], s[13], s[14], s[15]]).toEqual(['kosong', 'terisi', 'terisi', 'kosong']);
  });
  it('jam dengan harga berbeda ditandai, dan jam mulai berhenti sebelum tutup', () => {
    const s = run();
    expect([s[15], s[16], s[17]]).toEqual(['kosong', 'harga', 'harga']);
    expect(s[21]).toBe('harga');
    expect(s[22]).toBeUndefined();
  });
  it('jam yang sudah lewat', () => {
    expect(run({ now: wibHourToDate(DATE, 9) })[9]).toBe('lewat');
  });
  it('petugas yang dipesan harus kosong; jam petugas di booking sendiri dilepas', () => {
    const wasit = (busy_hours: number[]): StaffSlot => ({ kind: 'wasit', price_per_hour: 50000, slot: 1, busy_hours });
    const s = run({ kinds: ['wasit'], schedule: [wasit([10, 11, 14])] });
    expect([s[9], s[11], s[12], s[13], s[14]]).toEqual(['kosong', 'kosong', 'kosong', 'petugas', 'petugas']);
  });
});
