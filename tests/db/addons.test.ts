import { afterAll, describe, expect, it } from 'vitest';
import { admin, anon, cleanup, dayAt, dayDate, makeCourt, makeStaff, makeUser, type TestUser } from './helpers';

// Tanggal jauh supaya tidak bentrok dengan data demo (reset-demo mengisi hari -3 s/d +1).
const DAY = 12;
type Kind = 'wasit' | 'fotografer';

afterAll(cleanup);

const book = (u: TestUser, court: string, hour: number, hours: number, services: Kind[] = []) =>
  u.client.rpc('create_booking', { p_court_id: court, p_start_at: dayAt(DAY, hour), p_hours: hours, p_services: services });

async function activeStaff(kind: Kind): Promise<string[]> {
  const { data, error } = await admin.from('staff').select('id').eq('kind', kind).eq('is_active', true);
  if (error) throw error;
  return data.map((r) => r.id);
}

async function price(kind: Kind): Promise<number> {
  const { data, error } = await admin.from('services').select('price_per_hour').eq('kind', kind).single();
  if (error) throw error;
  return data.price_per_hour;
}

/** Tugaskan semua staf jenis itu yang masih kosong pada jam tersebut, kecuali `leave` orang. Mengembalikan id booking. */
async function fill(kind: Kind, hour: number, leave = 0): Promise<string[]> {
  const { data, error } = await admin.rpc('get_staff_schedule', { p_date: dayDate(DAY) });
  if (error) throw error;
  const free = (data as Array<{ kind: Kind; busy_hours: number[] }>).filter(
    (s) => s.kind === kind && !s.busy_hours.includes(hour),
  ).length;
  const n = free - leave;
  filler ??= await makeUser();
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = await book(filler, await makeCourt(), hour, 1, [kind]);
    expect(r.error).toBeNull();
    // Lunas supaya akun pengisi tidak kena batas 3 booking menunggu bayar; staf tetap terpakai.
    await admin.from('bookings').update({ status: 'lunas', paid_at: new Date().toISOString() }).eq('id', r.data.id);
    ids.push(r.data.id);
  }
  return ids;
}
let filler: TestUser | undefined;

describe('penugasan staf', () => {
  it('penugasan wasit menambah total dan bisa dibaca pemilik beserta nama staf', async () => {
    await makeStaff('wasit');
    const u = await makeUser();
    const court = await makeCourt(100000, 150000);
    const tarif = await price('wasit');
    const r = await book(u, court, 10, 2, ['wasit']);
    expect(r.error).toBeNull();
    expect(r.data.total_price).toBe(200000 + tarif * 2);

    const own = await u.client.from('booking_staff').select('kind, price_per_hour, subtotal, staff(name)').eq('booking_id', r.data.id);
    expect(own.error).toBeNull();
    expect(own.data).toHaveLength(1);
    expect(own.data![0]).toMatchObject({ kind: 'wasit', price_per_hour: tarif, subtotal: tarif * 2 });
    expect((own.data![0].staff as unknown as { name: string }).name).toBeTruthy();

    const other = await makeUser();
    const peek = await other.client.from('booking_staff').select('kind').eq('booking_id', r.data.id);
    expect(peek.data ?? []).toHaveLength(0);
  });

  it('semua wasit penuh ditolak utuh', async () => {
    await makeStaff('wasit');
    await fill('wasit', 11);
    const u = await makeUser();
    const r = await book(u, await makeCourt(), 11, 1, ['wasit']);
    expect(r.error?.message).toBe('Wasit sudah penuh di jam itu');
    const { data } = await admin.from('bookings').select('id').eq('user_id', u.id);
    expect(data).toHaveLength(0);
  });

  it('dua pemesanan bersamaan untuk wasit terakhir, hanya satu berhasil', async () => {
    await makeStaff('wasit');
    await fill('wasit', 13, 1);
    const [u1, u2] = await Promise.all([makeUser(), makeUser()]);
    const [c1, c2] = await Promise.all([makeCourt(), makeCourt()]);
    const results = await Promise.all([book(u1, c1, 13, 1, ['wasit']), book(u2, c2, 13, 1, ['wasit'])]);
    expect(results.filter((r) => !r.error)).toHaveLength(1);
    expect(results.find((r) => r.error)!.error!.message).toBe('Wasit sudah penuh di jam itu');
  });

  it('staf dilepas saat booking kedaluwarsa', async () => {
    await makeStaff('fotografer');
    const ids = await fill('fotografer', 14);
    await admin
      .from('bookings')
      .update({ status: 'menunggu_bayar', paid_at: null, expires_at: new Date(Date.now() - 60_000).toISOString() })
      .eq('id', ids[0]);
    const u = await makeUser();
    const r = await book(u, await makeCourt(), 14, 1, ['fotografer']);
    expect(r.error).toBeNull();
  });

  it('staf dilepas saat dibatalkan pengelola', async () => {
    await makeStaff('fotografer');
    const ids = await fill('fotografer', 15);
    const boss = await makeUser('pengelola');
    const cancel = await boss.client.rpc('cancel_booking', { p_booking_id: ids[0] });
    expect(cancel.error).toBeNull();
    const u = await makeUser();
    const r = await book(u, await makeCourt(), 15, 1, ['fotografer']);
    expect(r.error).toBeNull();
  });

  it('tarif diubah, total dan rincian lama tetap', async () => {
    await makeStaff('fotografer');
    const tarif = await price('fotografer');
    const u = await makeUser();
    const r = await book(u, await makeCourt(100000, 150000), 16, 1, ['fotografer']);
    expect(r.error).toBeNull();
    try {
      await admin.from('services').update({ price_per_hour: 999000 }).eq('kind', 'fotografer');
      const { data: b } = await admin.from('bookings').select('total_price').eq('id', r.data.id).single();
      expect(b!.total_price).toBe(100000 + tarif);
      const { data: bs } = await admin.from('booking_staff').select('price_per_hour, subtotal').eq('booking_id', r.data.id).single();
      expect(bs).toEqual({ price_per_hour: tarif, subtotal: tarif });
    } finally {
      await admin.from('services').update({ price_per_hour: tarif }).eq('kind', 'fotografer');
    }
  });

  it('staf nonaktif tidak ditugaskan', async () => {
    const mine = await makeStaff('wasit');
    const others = (await activeStaff('wasit')).filter((id) => id !== mine);
    try {
      await admin.from('staff').update({ is_active: false }).in('id', others);
      const u = await makeUser();
      const r = await book(u, await makeCourt(), 9, 1, ['wasit']);
      expect(r.error).toBeNull();
      const { data } = await admin.from('booking_staff').select('staff_id').eq('booking_id', r.data.id).single();
      expect(data!.staff_id).toBe(mine);

      await admin.from('staff').update({ is_active: false }).eq('id', mine);
      const u2 = await makeUser();
      const r2 = await book(u2, await makeCourt(), 9, 1, ['wasit']);
      expect(r2.error?.message).toBe('Wasit sudah penuh di jam itu');
    } finally {
      await admin.from('staff').update({ is_active: true }).in('id', others);
    }
  });

  it('layanan nonaktif ditolak dengan pesan jelas', async () => {
    try {
      await admin.from('services').update({ is_active: false }).eq('kind', 'fotografer');
      const u = await makeUser();
      const r = await book(u, await makeCourt(), 18, 1, ['fotografer']);
      expect(r.error?.message).toBe('Layanan itu sedang tidak tersedia');
    } finally {
      await admin.from('services').update({ is_active: true }).eq('kind', 'fotografer');
    }
  });

  it('booking tanpa layanan tetap berjalan dengan 3 parameter', async () => {
    const u = await makeUser();
    const r = await u.client.rpc('create_booking', { p_court_id: await makeCourt(), p_start_at: dayAt(DAY, 20), p_hours: 1 });
    expect(r.error).toBeNull();
    expect(r.data.total_price).toBe(150000);
  });
});

describe('jadwal staf untuk publik', () => {
  it('get_staff_schedule tanpa nama dan menandai jam sibuk', async () => {
    await makeStaff('wasit');
    const u = await makeUser();
    const r = await book(u, await makeCourt(), 17, 2, ['wasit']);
    expect(r.error).toBeNull();
    const s = await anon().rpc('get_staff_schedule', { p_date: dayDate(DAY) });
    expect(s.error).toBeNull();
    const rows = s.data as Array<Record<string, unknown>>;
    expect(Object.keys(rows[0]).sort()).toEqual(['busy_hours', 'kind', 'price_per_hour', 'slot']);
    const busy = rows.filter((x) => x.kind === 'wasit' && (x.busy_hours as number[]).includes(17));
    expect(busy.length).toBeGreaterThan(0);
    expect(busy.some((x) => (x.busy_hours as number[]).includes(18))).toBe(true);
  });

  it('pengunjung tidak bisa membaca staf dan penugasan', async () => {
    const a = anon();
    const staff = await a.from('staff').select('name');
    expect(staff.data ?? []).toHaveLength(0);
    const bs = await a.from('booking_staff').select('kind');
    expect(bs.data ?? []).toHaveLength(0);
  });
});
