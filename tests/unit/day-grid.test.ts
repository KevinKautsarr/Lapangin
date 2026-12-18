import { describe, expect, it } from 'vitest';
import { courtDay } from '@/lib/booking/day-grid';
import type { BookingStatus } from '@/lib/types';

const at = (h: number) => new Date(`2026-12-18T${String(h).padStart(2, '0')}:00:00+07:00`).toISOString();
const b = (start: number, end: number, status: BookingStatus = 'lunas') => ({ id: `${start}`, start_at: at(start), end_at: at(end), status });
const day = (list: ReturnType<typeof b>[], now: string) => courtDay(list, '2026-12-18', new Date(now).getTime());
const pagi = '2026-12-18T06:00:00+07:00';

describe('jadwal harian satu lapangan', () => {
  it('hari kosong: 15 jam dari 08.00, jam pertama bisa diisi 15 jam berurutan', () => {
    const d = day([], pagi);
    expect(d.blocks).toEqual([]);
    expect(d.free).toHaveLength(15);
    expect(d.free[0]).toEqual({ hour: 8, past: false, run: 15 });
    expect(d.free[14]).toEqual({ hour: 22, past: false, run: 1 });
  });
  it('booking jadi satu blok dan memotong jam kosong berurutan sebelumnya', () => {
    const d = day([b(19, 21)], pagi);
    expect(d.blocks.map((x) => [x.start, x.hours])).toEqual([[19, 2]]);
    expect(d.free.map((f) => f.hour)).not.toContain(20);
    expect(d.free.find((f) => f.hour === 17)?.run).toBe(2);
    expect(d.free.find((f) => f.hour === 21)?.run).toBe(2);
  });
  it('booking batal dan kedaluwarsa tidak menempati jam', () => {
    const d = day([b(10, 11, 'batal'), b(12, 13, 'kedaluwarsa'), b(14, 15, 'menunggu_bayar')], pagi);
    expect(d.blocks.map((x) => x.start)).toEqual([14]);
    expect(d.free).toHaveLength(14);
  });
  it('jam yang sedang berjalan masih bisa diisi; yang sudah selesai tidak', () => {
    const d = day([], '2026-12-18T19:10:00+07:00');
    expect(d.free.find((f) => f.hour === 18)?.past).toBe(true);
    expect(d.free.find((f) => f.hour === 19)?.past).toBe(false);
  });
});
