import { describe, expect, it } from 'vitest';
import { buildSlots, canExtend } from '@/lib/booking/slots';

const now = new Date('2026-12-10T07:30:00Z'); // 14.30 WIB
const court = { price_day: 100000, price_night: 150000 };
const taken = [{ start_at: '2026-12-10T19:00:00+07:00', end_at: '2026-12-10T21:00:00+07:00' }];

describe('buildSlots', () => {
  const s = buildSlots('2026-12-10', court, taken, now);
  const at = (h: number) => s.find((x) => x.hour === h)!;

  it('berisi 15 slot mulai 08.00', () => {
    expect(s).toHaveLength(15);
    expect(s[0].hour).toBe(8);
    expect(s[14].hour).toBe(22);
  });
  it('jam yang sedang berjalan berstatus lewat', () => {
    expect(at(14).status).toBe('lewat');
    expect(at(15).status).toBe('kosong');
  });
  it('jam yang beririsan dengan booking berstatus terisi', () => {
    expect(at(19).status).toBe('terisi');
    expect(at(20).status).toBe('terisi');
    expect(at(21).status).toBe('kosong');
  });
  it('harga malam mulai 17.00', () => {
    expect(at(16).price).toBe(100000);
    expect(at(17).price).toBe(150000);
  });
});

describe('canExtend', () => {
  const s = buildSlots('2026-12-10', court, taken, now);
  it('boleh jika semua jam kosong', () => {
    expect(canExtend(s, 17, 2)).toBe(true);
  });
  it('tidak boleh menabrak jam terisi', () => {
    expect(canExtend(s, 18, 2)).toBe(false);
  });
  it('tidak boleh melewati jam tutup', () => {
    expect(canExtend(s, 21, 3)).toBe(false);
  });
  it('tidak boleh lebih dari 3 jam', () => {
    expect(canExtend(s, 15, 4)).toBe(false);
  });
});
