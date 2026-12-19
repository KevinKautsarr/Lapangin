'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export interface ActionState {
  error?: string;
}

async function run(fn: 'pay_booking' | 'cancel_booking', formData: FormData): Promise<ActionState> {
  const id = String(formData.get('booking_id') ?? '');
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, { p_booking_id: id });
  if (error) return { error: error.code === 'P0001' ? error.message : 'Gagal. Coba lagi.' };
  revalidatePath('/', 'layout');
  return {};
}

export async function payBooking(_: ActionState, formData: FormData): Promise<ActionState> {
  return run('pay_booking', formData);
}

export async function cancelBooking(_: ActionState, formData: FormData): Promise<ActionState> {
  return run('cancel_booking', formData);
}

export async function rescheduleBooking(_: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get('booking_id') ?? '');
  const startAt = new Date(String(formData.get('start_at') ?? ''));
  if (Number.isNaN(startAt.getTime())) return { error: 'Pilih jam baru dulu.' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('reschedule_booking', { p_booking_id: id, p_start_at: startAt.toISOString() });
  if (error) {
    if (error.code === 'P0001') return { error: error.message };
    if (error.code === 'PGRST202') return { error: 'Fitur ini menunggu pembaruan database.' };
    return { error: 'Jadwal gagal dipindah. Coba lagi.' };
  }
  revalidatePath('/', 'layout');
  redirect(`/booking/${id}?pindah=1`);
}
