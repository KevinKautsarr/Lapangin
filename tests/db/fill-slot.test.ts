import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, dayAt, dayDate, makeCourt, makeUser, type TestUser } from './helpers';

let penyewa: TestUser;
let boss: TestUser;
beforeAll(async () => {
  [penyewa, boss] = await Promise.all([makeUser(), makeUser('pengelola')]);
});
afterAll(cleanup);

// Hari ke-60: jauh dari booking demo supaya pemasukan hari itu hanya dari tes ini.
const DAY = 60;
const fill = (u: TestUser, court: string, hour: number, hours: number, kind: string, label: string | null = null) =>
  u.client.rpc('admin_fill_slot', { p_court_id: court, p_start_at: dayAt(DAY, hour), p_hours: hours, p_kind: kind, p_label: label });

describe('admin_fill_slot', () => {
  it('booking manual langsung lunas dengan harga dari server', async () => {
    const court = await makeCourt(100000, 150000);
    const r = await fill(boss, court, 16, 2, 'manual', ' Budi ');
    expect(r.error).toBeNull();
    expect(r.data).toMatchObject({ status: 'lunas', kind: 'manual', label: 'Budi', total_price: 250000 });
  });

  it('penyewa tidak bisa memakainya', async () => {
    const court = await makeCourt();
    expect((await fill(penyewa, court, 10, 1, 'manual', 'Budi')).error?.message).toBe('Khusus pengelola');
  });

  it('jam tutup terlihat terisi, menolak isian lain, dan bisa dibuka lagi', async () => {
    const court = await makeCourt();
    const closed = await fill(boss, court, 8, 15, 'tutup');
    expect(closed.error).toBeNull();
    expect(closed.data.total_price).toBe(0);
    const taken = await penyewa.client.rpc('get_taken_slots', { p_court_id: court, p_date: dayDate(DAY) });
    expect(taken.data).toHaveLength(1);
    expect((await fill(boss, court, 19, 1, 'manual', 'Budi')).error?.message).toBe('Sebagian jam itu sudah terisi');
    expect((await boss.client.rpc('cancel_booking', { p_booking_id: closed.data.id })).error).toBeNull();
    expect((await fill(boss, court, 19, 1, 'manual', 'Budi')).error).toBeNull();
  });

  it('menolak nama kosong, durasi berlebih, dan jam lewat', async () => {
    const court = await makeCourt();
    expect((await fill(boss, court, 10, 1, 'manual', ' ')).error?.message).toBe('Isi nama pelanggan');
    expect((await fill(boss, court, 10, 4, 'manual', 'Budi')).error?.message).toBe('Durasi 1 sampai 3 jam');
    expect((await fill(boss, court, 22, 2, 'tutup')).error?.message).toBe('Jam di luar jam buka');
    const past = await boss.client.rpc('admin_fill_slot', { p_court_id: court, p_start_at: dayAt(-1, 10), p_hours: 1, p_kind: 'tutup' });
    expect(past.error?.message).toBe('Jam itu sudah lewat');
  });

  it('jam tutup tidak dihitung sebagai booking di pemasukan', async () => {
    const date = dayDate(DAY + 1);
    const before = await boss.client.rpc('revenue_summary', { p_from: date, p_to: date });
    const court = await makeCourt();
    const r = await boss.client.rpc('admin_fill_slot', { p_court_id: court, p_start_at: dayAt(DAY + 1, 10), p_hours: 1, p_kind: 'tutup' });
    expect(r.error).toBeNull();
    const after = await boss.client.rpc('revenue_summary', { p_from: date, p_to: date });
    expect(after.data).toEqual(before.data);
  });
});
