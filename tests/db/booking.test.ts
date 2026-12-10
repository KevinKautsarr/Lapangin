import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { admin, cleanup, makeCourt, makeUser, tomorrowAt, tomorrowDate, type TestUser } from './helpers';

let a: TestUser;
let b: TestUser;
let boss: TestUser;

beforeAll(async () => {
  [a, b, boss] = await Promise.all([makeUser(), makeUser(), makeUser('pengelola')]);
});
// Satu akun maksimal 3 booking menunggu bayar (migrasi protect_demo): bersihkan setelah tiap tes
// supaya akun yang sama bisa dipakai ulang tanpa membuat banyak akun (login Supabase dibatasi).
afterEach(async () => {
  await admin.from('bookings').update({ status: 'batal' }).in('user_id', [a.id, b.id]).eq('status', 'menunggu_bayar');
});
afterAll(cleanup);

const book = (u: TestUser, court: string, hour: number, hours: number) =>
  u.client.rpc('create_booking', { p_court_id: court, p_start_at: tomorrowAt(hour), p_hours: hours });

describe('create_booking', () => {
  it('dua booking bersamaan di slot yang sama, hanya satu berhasil', async () => {
    const court = await makeCourt();
    const results = await Promise.all([book(a, court, 10, 1), book(b, court, 10, 1)]);
    const ok = results.filter((r) => !r.error);
    const failed = results.filter((r) => r.error);
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(1);
    expect(failed[0].error!.message).toBe('Jam itu sudah dipesan orang lain');
  });

  it('booking yang beririsan sebagian ditolak', async () => {
    const court = await makeCourt();
    expect((await book(a, court, 18, 2)).error).toBeNull();
    const second = await book(b, court, 19, 1);
    expect(second.error?.message).toBe('Jam itu sudah dipesan orang lain');
  });

  it('booking bersebelahan diterima', async () => {
    const court = await makeCourt();
    expect((await book(a, court, 12, 1)).error).toBeNull();
    expect((await book(b, court, 13, 1)).error).toBeNull();
  });

  it('melewati jam tutup ditolak', async () => {
    const court = await makeCourt();
    const r = await book(a, court, 22, 3);
    expect(r.error?.message).toBe('Booking harus selesai paling lambat 23.00');
  });

  it('pengunjung tanpa login tidak bisa memesan', async () => {
    const court = await makeCourt();
    const { anon } = await import('./helpers');
    const r = await anon().rpc('create_booking', { p_court_id: court, p_start_at: tomorrowAt(9), p_hours: 1 });
    expect(r.error).not.toBeNull();
  });

  it('harga campuran dihitung server dan tersimpan meski harga diubah', async () => {
    const court = await makeCourt(100000, 150000);
    const r = await book(a, court, 16, 2);
    expect(r.error).toBeNull();
    expect(r.data.total_price).toBe(250000);
    const upd = await boss.client.from('courts').update({ price_night: 999000 }).eq('id', court);
    expect(upd.error).toBeNull();
    const { data } = await admin.from('bookings').select('total_price').eq('id', r.data.id).single();
    expect(data!.total_price).toBe(250000);
  });

  it('lapangan nonaktif tidak bisa dipesan', async () => {
    const court = await makeCourt();
    await admin.from('courts').update({ is_active: false }).eq('id', court);
    const r = await book(a, court, 11, 1);
    expect(r.error?.message).toBe('Lapangan tidak tersedia');
  });
});

describe('kedaluwarsa dan pembayaran', () => {
  it('booking kedaluwarsa membuka slot dan tidak bisa dibayar', async () => {
    const court = await makeCourt();
    const first = await book(a, court, 15, 1);
    expect(first.error).toBeNull();
    await admin
      .from('bookings')
      .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
      .eq('id', first.data.id);

    const taken = await b.client.rpc('get_taken_slots', { p_court_id: court, p_date: tomorrowDate() });
    expect(taken.data).toHaveLength(0);

    const second = await book(b, court, 15, 1);
    expect(second.error).toBeNull();

    const pay = await a.client.rpc('pay_booking', { p_booking_id: first.data.id });
    expect(pay.error?.message).toBe('Booking tidak bisa dibayar');
  });

  it('bayar setelah waktu habis ditolak dengan pesan yang jelas', async () => {
    const court = await makeCourt();
    const r = await book(a, court, 20, 1);
    await admin
      .from('bookings')
      .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
      .eq('id', r.data.id);
    const pay = await a.client.rpc('pay_booking', { p_booking_id: r.data.id });
    expect(pay.error?.message).toBe('Waktu bayar sudah habis');
  });

  it('pemilik bisa membayar, orang lain tidak', async () => {
    const court = await makeCourt();
    const r = await book(a, court, 9, 1);
    const other = await b.client.rpc('pay_booking', { p_booking_id: r.data.id });
    expect(other.error?.message).toBe('Booking tidak bisa dibayar');
    const pay = await a.client.rpc('pay_booking', { p_booking_id: r.data.id });
    expect(pay.error).toBeNull();
    expect(pay.data.status).toBe('lunas');
  });

  it('penyewa tidak bisa membatalkan booking lunas, pengelola bisa', async () => {
    const court = await makeCourt();
    const r = await book(a, court, 14, 1);
    await a.client.rpc('pay_booking', { p_booking_id: r.data.id });
    const self = await a.client.rpc('cancel_booking', { p_booking_id: r.data.id });
    expect(self.error?.message).toBe('Booking ini tidak bisa dibatalkan');
    const byBoss = await boss.client.rpc('cancel_booking', { p_booking_id: r.data.id });
    expect(byBoss.error).toBeNull();
    expect(byBoss.data.status).toBe('batal');
  });
});
