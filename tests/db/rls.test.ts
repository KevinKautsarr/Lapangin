import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { anon, cleanup, makeCourt, makeUser, tomorrowAt, tomorrowDate, type TestUser } from './helpers';

let a: TestUser;
let b: TestUser;
let boss: TestUser;
let court: string;
let bookingId: string;

beforeAll(async () => {
  [a, b, boss] = await Promise.all([makeUser(), makeUser(), makeUser('pengelola')]);
  court = await makeCourt(100000, 150000);
  const r = await a.client.rpc('create_booking', { p_court_id: court, p_start_at: tomorrowAt(8), p_hours: 1 });
  if (r.error) throw r.error;
  bookingId = r.data.id;
  const pay = await a.client.rpc('pay_booking', { p_booking_id: bookingId });
  if (pay.error) throw pay.error;
});
afterAll(cleanup);

describe('keamanan data', () => {
  it('pengunjung tidak melihat data pemesan tapi melihat jam terisi', async () => {
    const guest = anon();
    const rows = await guest.from('bookings').select('*').eq('court_id', court);
    expect(rows.data ?? []).toHaveLength(0);
    const taken = await guest.rpc('get_taken_slots', { p_court_id: court, p_date: tomorrowDate() });
    expect(taken.error).toBeNull();
    expect(taken.data).toHaveLength(1);
    expect(Object.keys(taken.data[0]).sort()).toEqual(['end_at', 'start_at']);
  });

  it('penyewa hanya melihat booking miliknya', async () => {
    const own = await a.client.from('bookings').select('id').eq('id', bookingId);
    expect(own.data).toHaveLength(1);
    const other = await b.client.from('bookings').select('id').eq('id', bookingId);
    expect(other.data).toHaveLength(0);
  });

  it('penyewa tidak bisa mengubah booking langsung', async () => {
    await b.client.from('bookings').update({ total_price: 1 }).eq('id', bookingId);
    await a.client.from('bookings').update({ total_price: 1 }).eq('id', bookingId);
    const { data } = await boss.client.from('bookings').select('total_price').eq('id', bookingId).single();
    expect(data!.total_price).toBe(100000);
  });

  it('penyewa tidak bisa mengubah harga lapangan', async () => {
    await a.client.from('courts').update({ price_day: 1 }).eq('id', court);
    const { data } = await anon().from('courts').select('price_day').eq('id', court).single();
    expect(data!.price_day).toBe(100000);
  });

  it('penyewa tidak bisa menjadikan dirinya pengelola', async () => {
    const r = await a.client.from('profiles').update({ role: 'pengelola' }).eq('id', a.id);
    expect(r.error).not.toBeNull();
    const isBoss = await a.client.rpc('is_pengelola');
    expect(isBoss.data).toBe(false);
  });

  it('penyewa tidak bisa melihat pemasukan', async () => {
    const r = await a.client.rpc('revenue_summary', { p_from: tomorrowDate(), p_to: tomorrowDate() });
    expect(r.error?.message).toBe('Khusus pengelola');
  });

  it('pemasukan memakai tanggal WIB', async () => {
    // Booking 08.00 WIB = 01.00 UTC, harus tercatat di tanggal WIB yang sama.
    const r = await boss.client.rpc('revenue_summary', { p_from: tomorrowDate(), p_to: tomorrowDate() });
    expect(r.error).toBeNull();
    expect(r.data).toHaveLength(1);
    expect(r.data[0].day).toBe(tomorrowDate());
    expect(Number(r.data[0].total)).toBeGreaterThanOrEqual(100000);
  });
});
