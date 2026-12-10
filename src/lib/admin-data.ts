import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { addDays, wibHourToDate } from '@/lib/booking/time';
import type { Booking, Court } from '@/lib/types';

export type AdminBooking = Booking & {
  courts: Pick<Court, 'name'> | null;
  profiles: { full_name: string | null } | null;
};

/** Semua booking pada satu tanggal WIB. RLS memastikan hanya pengelola yang melihat semuanya. */
export async function getBookingsOn(date: string): Promise<AdminBooking[]> {
  const supabase = await createClient();
  await supabase.rpc('expire_stale_bookings');
  const { data, error } = await supabase
    .from('bookings')
    .select('*, courts(name), profiles(full_name)')
    .gte('start_at', wibHourToDate(date, 0).toISOString())
    .lt('start_at', wibHourToDate(addDays(date, 1), 0).toISOString())
    .order('start_at');
  if (error) throw new Error('Gagal memuat booking');
  return data as AdminBooking[];
}

export async function getAllCourts(): Promise<Court[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('courts').select('*').order('name');
  if (error) throw new Error('Gagal memuat lapangan');
  return data as Court[];
}

export interface RevenueDay {
  day: string;
  total: number;
  count: number;
}

export async function getRevenue(from: string, to: string): Promise<RevenueDay[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('revenue_summary', { p_from: from, p_to: to });
  if (error) throw new Error('Gagal memuat pemasukan');
  return (data ?? []).map((r: { day: string; total: number | string; count: number | string }) => ({
    day: r.day,
    total: Number(r.total),
    count: Number(r.count),
  }));
}
