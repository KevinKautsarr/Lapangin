import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { SERVICE_KINDS } from '@/lib/booking/addons';
import type { Booking, BookingStaff, Court, StaffSlot, TakenSlot } from '@/lib/types';

/** Tambahan berurutan tetap: wasit lalu fotografer. */
export function sortAddons(list: BookingStaff[] | null | undefined): BookingStaff[] {
  return [...(list ?? [])].sort((a, b) => SERVICE_KINDS.indexOf(a.kind) - SERVICE_KINDS.indexOf(b.kind));
}

export async function getActiveCourts(): Promise<Court[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('courts').select('*').eq('is_active', true).order('name');
  if (error) throw new Error('Gagal memuat lapangan');
  return data as Court[];
}

export async function getCourt(id: string): Promise<Court | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from('courts').select('*').eq('id', id).maybeSingle();
  return (data as Court | null) ?? null;
}

export type BookingWithCourt = Booking & {
  courts: Pick<Court, 'name' | 'price_day' | 'price_night'> | null;
  booking_staff: BookingStaff[];
};

const BOOKING_SELECT = '*, courts(name, price_day, price_night), booking_staff(kind, price_per_hour, subtotal, staff(name))';

/** Tandai booking yang lewat 15 menit sebagai kedaluwarsa, supaya status yang tampil benar. */
export async function expireStale(): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc('expire_stale_bookings');
}

/** Booking milik pengguna (atau semua, bagi pengelola); RLS yang membatasi. */
export async function getBooking(id: string): Promise<BookingWithCourt | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from('bookings')
    .select(BOOKING_SELECT)
    .eq('id', id)
    .maybeSingle();
  return (data as BookingWithCourt | null) ?? null;
}

export async function getMyBookings(userId: string): Promise<BookingWithCourt[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('bookings')
    .select(BOOKING_SELECT)
    .eq('user_id', userId)
    .order('start_at', { ascending: false })
    .limit(100);
  if (error) throw new Error('Gagal memuat booking');
  // Booking manual dan jam tutup dicatat atas nama pengelola, tapi bukan booking pribadinya.
  return (data as BookingWithCourt[]).filter((b) => (b.kind ?? 'online') === 'online');
}

/** Jadwal staf aktif pada satu tanggal WIB (tanpa nama), untuk menghitung ketersediaan tambahan. */
export async function getStaffSchedule(date: string): Promise<StaffSlot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_staff_schedule', { p_date: date });
  if (error) throw new Error('Gagal memuat jadwal staf');
  return (data ?? []) as StaffSlot[];
}

export async function getTakenSlots(courtId: string, date: string): Promise<TakenSlot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_taken_slots', { p_court_id: courtId, p_date: date });
  if (error) throw new Error('Gagal memuat jadwal');
  return (data ?? []) as TakenSlot[];
}
