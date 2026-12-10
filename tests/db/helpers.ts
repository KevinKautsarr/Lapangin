import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { addDays, wibDateString, wibHourToDate } from '@/lib/booking/time';

config({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!url || !anonKey || !serviceKey) {
  throw new Error('Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY di .env.local');
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

export const admin = createClient(url, serviceKey, noSession);
export const anon = (): SupabaseClient => createClient(url, anonKey, noSession);

export interface TestUser {
  id: string;
  client: SupabaseClient;
}

const createdUsers: string[] = [];
const createdCourts: string[] = [];

export async function makeUser(
  role: 'penyewa' | 'pengelola' = 'penyewa',
  opts: { demo?: boolean } = {},
): Promise<TestUser & { email: string; password: string }> {
  const email = `uji-${randomUUID()}@lapangin.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: 'Pengguna Uji' },
    app_metadata: opts.demo ? { demo: true } : undefined,
  });
  if (error) throw error;
  createdUsers.push(data.user.id);
  if (role === 'pengelola') {
    const { error: e } = await admin.from('profiles').update({ role }).eq('id', data.user.id);
    if (e) throw e;
  }
  const client = anon();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, client, email, password };
}

export async function makeCourt(price_day = 100000, price_night = 150000): Promise<string> {
  const { data, error } = await admin
    .from('courts')
    .insert({ name: `Lapangan Uji ${randomUUID().slice(0, 8)}`, price_day, price_night })
    .select('id')
    .single();
  if (error) throw error;
  createdCourts.push(data.id);
  return data.id;
}

/** Besok (WIB) pada jam tertentu, sebagai ISO string. */
export function tomorrowAt(hour: number): string {
  return wibHourToDate(addDays(wibDateString(new Date()), 1), hour).toISOString();
}

export function tomorrowDate(): string {
  return addDays(wibDateString(new Date()), 1);
}

/** Hari ke-n dari hari ini (WIB) pada jam tertentu, sebagai ISO string. */
export function dayAt(offsetDays: number, hour: number): string {
  return wibHourToDate(addDays(wibDateString(new Date()), offsetDays), hour).toISOString();
}

export function dayDate(offsetDays: number): string {
  return addDays(wibDateString(new Date()), offsetDays);
}

const createdStaff: string[] = [];

export async function makeStaff(kind: 'wasit' | 'fotografer', name = `Staf Uji ${randomUUID().slice(0, 6)}`): Promise<string> {
  const { data, error } = await admin.from('staff').insert({ name, kind }).select('id').single();
  if (error) throw error;
  createdStaff.push(data.id);
  return data.id;
}

export async function cleanup(): Promise<void> {
  if (createdCourts.length) {
    await admin.from('bookings').delete().in('court_id', createdCourts);
    await admin.from('courts').delete().in('id', createdCourts);
  }
  for (const id of createdUsers) await admin.auth.admin.deleteUser(id);
  if (createdStaff.length) {
    // Staf uji yang sempat ditugaskan di booking lain tidak bisa dihapus; cukup dinonaktifkan.
    const del = await admin.from('staff').delete().in('id', createdStaff);
    if (del.error) await admin.from('staff').update({ is_active: false }).in('id', createdStaff);
  }
  createdCourts.length = 0;
  createdUsers.length = 0;
  createdStaff.length = 0;
}
