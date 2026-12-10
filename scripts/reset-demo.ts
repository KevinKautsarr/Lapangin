/**
 * npm run reset-demo
 * Mengembalikan data demo: 2 akun demo, 3 lapangan, dan beberapa booking lunas.
 * Aman dijalankan berulang kali.
 */
import { config } from 'dotenv';
config({ path: '.env.local' });

import { createAdminClient } from '../src/lib/supabase/admin';
import { addDays, wibDateString, wibHourToDate } from '../src/lib/booking/time';
import { totalPrice } from '../src/lib/booking/pricing';

const admin = createAdminClient();

const COURTS = [
  { name: 'Lapangan A – Vinyl', description: 'Lantai vinyl, cocok untuk main cepat.', price_day: 120000, price_night: 150000 },
  { name: 'Lapangan B – Rumput Sintetis', description: 'Rumput sintetis, nyaman untuk kaki.', price_day: 150000, price_night: 180000 },
  { name: 'Lapangan C – Interlock', description: 'Lantai interlock, harga paling hemat.', price_day: 100000, price_night: 130000 },
];

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} belum diisi di .env.local`);
  return v;
}

async function ensureUser(email: string, password: string, fullName: string, role: 'penyewa' | 'pengelola') {
  let id: string | undefined;
  for (let page = 1; !id; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    id = data.users.find((u) => u.email === email)?.id;
    if (data.users.length < 200) break;
  }
  if (id) {
    const { error } = await admin.auth.admin.updateUserById(id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    id = data.user.id;
  }
  const { error } = await admin.from('profiles').update({ full_name: fullName, role }).eq('id', id);
  if (error) throw error;
  return id;
}

async function main() {
  const password = env('NEXT_PUBLIC_DEMO_PASSWORD');
  const penyewa = await ensureUser(env('NEXT_PUBLIC_DEMO_PENYEWA_EMAIL'), password, 'Penyewa Demo', 'penyewa');
  await ensureUser(env('NEXT_PUBLIC_DEMO_PENGELOLA_EMAIL'), password, 'Pengelola Demo', 'pengelola');

  // Hapus semua booking dan lapangan, lalu isi ulang.
  let r = await admin.from('bookings').delete().not('id', 'is', null);
  if (r.error) throw r.error;
  r = await admin.from('courts').delete().not('id', 'is', null);
  if (r.error) throw r.error;

  const { data: courts, error } = await admin.from('courts').insert(COURTS).select();
  if (error) throw error;

  // Booking contoh: 3 hari terakhir dan besok, semuanya lunas.
  const today = wibDateString(new Date());
  const plan: Array<[number, number, number, number]> = [
    // [selisih hari, indeks lapangan, jam mulai, durasi]
    [-3, 0, 19, 2], [-3, 1, 20, 1], [-3, 2, 16, 1],
    [-2, 0, 18, 1], [-2, 1, 19, 2], [-2, 2, 10, 1],
    [-1, 0, 20, 2], [-1, 1, 17, 1], [-1, 2, 19, 1], [-1, 1, 9, 1],
    [1, 0, 19, 2], [1, 1, 20, 1], [1, 2, 16, 1],
  ];
  const rows = plan.map(([day, ci, hour, hours]) => {
    const court = courts[ci];
    const start = wibHourToDate(addDays(today, day), hour);
    return {
      court_id: court.id,
      user_id: penyewa,
      start_at: start.toISOString(),
      end_at: new Date(start.getTime() + hours * 3_600_000).toISOString(),
      status: 'lunas' as const,
      total_price: totalPrice(court, start, hours),
      expires_at: start.toISOString(),
      paid_at: new Date(start.getTime() - 86_400_000).toISOString(),
    };
  });
  const ins = await admin.from('bookings').insert(rows);
  if (ins.error) throw ins.error;

  console.log(`Selesai: 2 akun demo, ${courts.length} lapangan, ${rows.length} booking contoh.`);
}

main().catch((e) => {
  console.error('Gagal reset demo:', e.message ?? e);
  process.exit(1);
});
