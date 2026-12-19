import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { admin, cleanup, dayAt, makeCourt, makeStaff, makeUser, type TestUser } from './helpers';

// Jauh dari data demo (reset-demo mengisi hari -3 s/d +1) dan dari addons.test (hari 12).
const DAY = 10;
let owner: TestUser;
let other: TestUser;
beforeAll(async () => {
  [owner, other] = await Promise.all([makeUser(), makeUser()]);
});
afterAll(cleanup);

async function paid(u: TestUser, court: string, startAt: string, hours: number, services: string[] = []): Promise<string> {
  const r = await u.client.rpc('create_booking', { p_court_id: court, p_start_at: startAt, p_hours: hours, p_services: services });
  expect(r.error).toBeNull();
  expect((await u.client.rpc('pay_booking', { p_booking_id: r.data.id })).error).toBeNull();
  return r.data.id;
}
const move = (u: TestUser, id: string, startAt: string) =>
  u.client.rpc('reschedule_booking', { p_booking_id: id, p_start_at: startAt });

describe('reschedule_booking', () => {
  it('memindahkan jam, menyimpan jadwal lama, dan hanya bisa sekali', async () => {
    const court = await makeCourt();
    const id = await paid(owner, court, dayAt(DAY, 9), 2);
    // Beririsan dengan jam lamanya sendiri: boleh.
    const r = await move(owner, id, dayAt(DAY, 10));
    expect(r.error).toBeNull();
    expect(r.data).toMatchObject({ status: 'lunas', total_price: 200000 });
    expect(Date.parse(r.data.start_at)).toBe(Date.parse(dayAt(DAY, 10)));
    expect(Date.parse(r.data.end_at)).toBe(Date.parse(dayAt(DAY, 12)));
    expect(Date.parse(r.data.rescheduled_from)).toBe(Date.parse(dayAt(DAY, 9)));
    expect((await move(owner, id, dayAt(DAY, 13))).error?.message).toBe('Booking ini sudah pernah dipindah');
  });

  it('menolak jam terisi, harga berbeda, di luar jam buka, dan terlalu jauh', async () => {
    const court = await makeCourt(100000, 150000);
    const id = await paid(owner, court, dayAt(DAY, 9), 2);
    await paid(other, court, dayAt(DAY, 13), 1);
    expect((await move(owner, id, dayAt(DAY, 12))).error?.message).toBe('Jam itu sudah dipesan orang lain');
    expect((await move(owner, id, dayAt(DAY, 16))).error?.message).toBe('Harga jam itu berbeda. Pilih jam dengan harga yang sama');
    expect((await move(owner, id, dayAt(DAY, 22))).error?.message).toBe('Jam di luar jam buka');
    expect((await move(owner, id, dayAt(14, 9))).error?.message).toBe('Booking paling jauh 14 hari ke depan');
    expect((await move(owner, id, dayAt(DAY, 9))).error?.message).toBe('Pilih jam yang berbeda dari jadwal sekarang');
    // Semua penolakan di atas tidak memakai jatah pindah.
    expect((await move(owner, id, dayAt(DAY, 10))).error).toBeNull();
  });

  it('hanya pemilik, hanya yang lunas, dan paling lambat 3 jam sebelum main', async () => {
    const court = await makeCourt();
    const id = await paid(owner, court, dayAt(DAY, 9), 1);
    expect((await move(other, id, dayAt(DAY, 10))).error?.message).toBe('Booking tidak ditemukan');

    const unpaid = await owner.client.rpc('create_booking', { p_court_id: court, p_start_at: dayAt(DAY, 14), p_hours: 1 });
    expect((await move(owner, unpaid.data.id, dayAt(DAY, 15))).error?.message).toBe('Hanya booking lunas yang bisa dipindah');

    const soon = Math.ceil(Date.now() / 3_600_000) * 3_600_000 + 3_600_000;
    await admin
      .from('bookings')
      .update({ start_at: new Date(soon).toISOString(), end_at: new Date(soon + 3_600_000).toISOString() })
      .eq('id', id);
    expect((await move(owner, id, dayAt(DAY, 10))).error?.message).toBe('Booking hanya bisa dipindah paling lambat 3 jam sebelum main');
  });

  it('wasit ikut pindah ke jam baru dengan tarif yang sama', async () => {
    await makeStaff('wasit');
    const court = await makeCourt();
    const id = await paid(owner, court, dayAt(DAY, 9), 1, ['wasit']);
    const before = await admin.from('booking_staff').select('subtotal').eq('booking_id', id).single();
    expect((await move(owner, id, dayAt(DAY, 11))).error).toBeNull();
    const after = await admin.from('booking_staff').select('subtotal, start_at, active').eq('booking_id', id).single();
    expect(after.data).toMatchObject({ subtotal: before.data!.subtotal, active: true });
    expect(Date.parse(after.data!.start_at)).toBe(Date.parse(dayAt(DAY, 11)));
  });
});
