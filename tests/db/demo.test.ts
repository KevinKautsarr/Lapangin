import { afterAll, describe, expect, it } from 'vitest';
import { anon, cleanup, makeCourt, makeUser, tomorrowAt } from './helpers';

afterAll(cleanup);

describe('akun demo terlindungi', () => {
  it('kata sandi akun demo tidak bisa diganti lewat API', async () => {
    const demo = await makeUser('pengelola', { demo: true });
    const r = await demo.client.auth.updateUser({ password: 'diganti-pengunjung-123' });
    expect(r.error).not.toBeNull();
    const again = await anon().auth.signInWithPassword({ email: demo.email, password: demo.password });
    expect(again.error).toBeNull();
  });

  it('akun biasa tetap bisa mengganti kata sandinya', async () => {
    const u = await makeUser();
    const r = await u.client.auth.updateUser({ password: 'kata-sandi-baru-123' });
    expect(r.error).toBeNull();
  });
});

describe('batas booking menunggu bayar', () => {
  it('maksimal 3 booking menunggu bayar sekaligus per akun', async () => {
    const u = await makeUser();
    const court = await makeCourt();
    for (const h of [9, 10, 11]) {
      const r = await u.client.rpc('create_booking', { p_court_id: court, p_start_at: tomorrowAt(h), p_hours: 1 });
      expect(r.error).toBeNull();
    }
    const fourth = await u.client.rpc('create_booking', { p_court_id: court, p_start_at: tomorrowAt(12), p_hours: 1 });
    expect(fourth.error?.message).toBe('Selesaikan atau batalkan booking yang menunggu bayar dulu');
  });
});
