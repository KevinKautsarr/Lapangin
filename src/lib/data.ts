import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Booking, Court, TakenSlot } from '@/lib/types';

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

export type BookingWithCourt = Booking & { courts: Pick<Court, 'name' | 'price_day' | 'price_night'> | null };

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
    .select('*, courts(name, price_day, price_night)')
    .eq('id', id)
    .maybeSingle();
  return (data as BookingWithCourt | null) ?? null;
}

export async function getMyBookings(userId: string): Promise<BookingWithCourt[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('bookings')
    .select('*, courts(name, price_day, price_night)')
    .eq('user_id', userId)
    .order('start_at', { ascending: false })
    .limit(100);
  if (error) throw new Error('Gagal memuat booking');
  return data as BookingWithCourt[];
}

export async function getTakenSlots(courtId: string, date: string): Promise<TakenSlot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_taken_slots', { p_court_id: courtId, p_date: date });
  if (error) throw new Error('Gagal memuat jadwal');
  return (data ?? []) as TakenSlot[];
}
