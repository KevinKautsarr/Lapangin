/**
 * npm run reset-demo
 * Mengembalikan data demo: 2 akun demo, 3 lapangan, 3 staf (wasit/fotografer), dan beberapa booking lunas.
 * Aman dijalankan berulang kali.
 */
import { config } from 'dotenv';
config({ path: '.env.local' });

import { createAdminClient } from '../src/lib/supabase/admin';
import { addDays, wibDateString, wibHourToDate } from '../src/lib/booking/time';
import { totalPrice } from '../src/lib/booking/pricing';

const admin = createAdminClient();

// ID tetap, supaya link /lapangan/<id> yang sudah dibagikan tetap hidup setelah reset.
const COURTS = [
  { id: 'a0000000-0000-4000-8000-00000000000a', name: 'Lapangan A – Vinyl', description: 'Lantai vinyl, cocok untuk main cepat.', price_day: 120000, price_night: 150000, is_active: true },
  { id: 'a0000000-0000-4000-8000-00000000000b', name: 'Lapangan B – Rumput Sintetis', description: 'Rumput sintetis, nyaman untuk kaki.', price_day: 150000, price_night: 180000, is_active: true },
  { id: 'a0000000-0000-4000-8000-00000000000c', name: 'Lapangan C – Interlock', description: 'Lantai interlock, harga paling hemat.', price_day: 100000, price_night: 130000, is_active: true },
];

const SERVICES = {
  wasit: { kind: 'wasit', price_per_hour: 50000, is_active: true },
  fotografer: { kind: 'fotografer', price_per_hour: 75000, is_active: true },
} as const;

const STAFF = [
  { id: 'b0000000-0000-4000-8000-000000000001', name: 'Budi Santoso', kind: 'wasit' },
  { id: 'b0000000-0000-4000-8000-000000000002', name: 'Rizky Pratama', kind: 'wasit' },
  { id: 'b0000000-0000-4000-8000-000000000003', name: 'Dewi Lestari', kind: 'fotografer' },
] as const;

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} belum diisi di .env.local`);
  return v;
}

/**
 * Akun demo dilindungi trigger dari perubahan kata sandi/email (lihat migrasi protect_demo),
 * jadi akun lama dihapus lalu dibuat ulang. Booking miliknya ikut terhapus (cascade).
 */
async function recreateDemoUser(email: string, password: string, fullName: string, role: 'penyewa' | 'pengelola') {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const old = data.users.find((u) => u.email === email);
    if (old) {
      const del = await admin.auth.admin.deleteUser(old.id);
      if (del.error) throw del.error;
      break;
    }
    if (data.users.length < 200) break;
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { demo: true },
  });
  if (error) throw error;
  const upd = await admin.from('profiles').update({ full_name: fullName, role }).eq('id', data.user.id);
  if (upd.error) throw upd.error;
  return data.user.id;
}

async function main() {
  const password = env('NEXT_PUBLIC_DEMO_PASSWORD');
  const penyewa = await recreateDemoUser(env('NEXT_PUBLIC_DEMO_PENYEWA_EMAIL'), password, 'Penyewa Demo', 'penyewa');
  await recreateDemoUser(env('NEXT_PUBLIC_DEMO_PENGELOLA_EMAIL'), password, 'Pengelola Demo', 'pengelola');

  // Hapus semua booking dan lapangan tambahan, lalu kembalikan 3 lapangan demo dengan ID tetap.
  let r = await admin.from('bookings').delete().not('id', 'is', null);
  if (r.error) throw r.error;
  r = await admin.from('courts').delete().not('id', 'in', `(${COURTS.map((c) => c.id).join(',')})`);
  if (r.error) throw r.error;

  const { data: courts, error } = await admin.from('courts').upsert(COURTS).select().order('name');
  if (error) throw error;

  // Booking contoh: 3 hari terakhir, hari ini (supaya dasbor demo tidak kosong), dan besok; semuanya lunas.
  const today = wibDateString(new Date());
  // Layanan tambahan: tarif awal, dan 2 wasit + 1 fotografer dengan ID tetap (staf lain dihapus).
  r = await admin.from('services').upsert(Object.values(SERVICES));
  if (r.error) throw r.error;
  r = await admin.from('staff').delete().not('id', 'in', `(${STAFF.map((s) => s.id).join(',')})`);
  if (r.error) throw r.error;
  r = await admin.from('staff').upsert(STAFF.map((s) => ({ ...s, is_active: true })));
  if (r.error) throw r.error;

  const plan: Array<[number, number, number, number, Array<keyof typeof SERVICES>?]> = [
    // [selisih hari, indeks lapangan, jam mulai, durasi, tambahan]
    [0, 0, 10, 1], [0, 1, 19, 2, ['wasit', 'fotografer']], [0, 2, 20, 1],
    [-3, 0, 19, 2], [-3, 1, 20, 1], [-3, 2, 16, 1],
    [-2, 0, 18, 1], [-2, 1, 19, 2], [-2, 2, 10, 1],
    [-1, 0, 20, 2, ['fotografer']], [-1, 1, 17, 1], [-1, 2, 19, 1], [-1, 1, 9, 1],
    [1, 0, 19, 2, ['wasit']], [1, 1, 20, 1], [1, 2, 16, 1],
  ];
  let addonCount = 0;
  for (const [day, ci, hour, hours, services = []] of plan) {
    const court = courts[ci];
    const start = wibHourToDate(addDays(today, day), hour);
    const end = new Date(start.getTime() + hours * 3_600_000);
    const addons = services.map((kind) => ({
      kind,
      // Booking contoh tidak beririsan, jadi staf pertama tiap jenis selalu kosong.
      staff_id: STAFF.find((s) => s.kind === kind)!.id,
      price_per_hour: SERVICES[kind].price_per_hour,
      subtotal: SERVICES[kind].price_per_hour * hours,
      start_at: start.toISOString(),
      end_at: end.toISOString(),
    }));
    const { data: booking, error: bErr } = await admin
      .from('bookings')
      .insert({
        court_id: court.id,
        user_id: penyewa,
        start_at: start.toISOString(),
        end_at: end.toISOString(),
        status: 'lunas' as const,
        total_price: totalPrice(court, start, hours) + addons.reduce((s, a) => s + a.subtotal, 0),
        expires_at: start.toISOString(),
        paid_at: new Date(start.getTime() - 86_400_000).toISOString(),
      })
      .select('id')
      .single();
    if (bErr) throw bErr;
    if (addons.length) {
      const a = await admin.from('booking_staff').insert(addons.map((x) => ({ ...x, booking_id: booking.id })));
      if (a.error) throw a.error;
      addonCount += addons.length;
    }
  }

  console.log(
    `Selesai: 2 akun demo, ${courts.length} lapangan, ${STAFF.length} staf, ${plan.length} booking contoh (${addonCount} tambahan).`,
  );
}

main().catch((e) => {
  console.error('Gagal reset demo:', e.message ?? e);
  process.exit(1);
});
