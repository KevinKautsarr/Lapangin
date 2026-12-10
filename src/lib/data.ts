import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Court, TakenSlot } from '@/lib/types';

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

export async function getTakenSlots(courtId: string, date: string): Promise<TakenSlot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_taken_slots', { p_court_id: courtId, p_date: date });
  if (error) throw new Error('Gagal memuat jadwal');
  return (data ?? []) as TakenSlot[];
}
