import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { addDays, wibHourToDate } from '@/lib/booking/time';
import { SERVICE_KINDS } from '@/lib/booking/addons';
import type { Booking, BookingStaff, Court, ServiceKind } from '@/lib/types';

export type AdminBooking = Booking & {
  courts: Pick<Court, 'name'> | null;
  profiles: { full_name: string | null } | null;
  booking_staff: BookingStaff[];
};

export interface Service {
  kind: ServiceKind;
  price_per_hour: number;
  is_active: boolean;
}

export interface Staff {
  id: string;
  name: string;
  kind: ServiceKind;
  is_active: boolean;
}

export async function getServices(): Promise<Service[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('services').select('kind, price_per_hour, is_active');
  if (error) throw new Error('Gagal memuat layanan');
  return (data as Service[]).sort((a, b) => SERVICE_KINDS.indexOf(a.kind) - SERVICE_KINDS.indexOf(b.kind));
}

export async function getAllStaff(): Promise<Staff[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('staff').select('id, name, kind, is_active').order('created_at');
  if (error) throw new Error('Gagal memuat staf');
  return data as Staff[];
}

export async function getAddonRevenue(from: string, to: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('addon_revenue', { p_from: from, p_to: to });
  if (error) throw new Error('Gagal memuat pemasukan tambahan');
  return Number(data ?? 0);
}

/** Semua booking pada satu tanggal WIB. RLS memastikan hanya pengelola yang melihat semuanya. */
export async function getBookingsOn(date: string): Promise<AdminBooking[]> {
  const supabase = await createClient();
  await supabase.rpc('expire_stale_bookings');
  const { data, error } = await supabase
    .from('bookings')
    .select('*, courts(name), profiles(full_name), booking_staff(kind, price_per_hour, subtotal, staff(name))')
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
