'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { parseCourtForm } from '@/lib/court-form';

export interface FormState {
  error?: string;
  ok?: boolean;
}

export async function saveCourt(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseCourtForm(formData);
  if ('error' in parsed) return { error: parsed.error };
  const id = String(formData.get('id') ?? '');
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from('courts').update(parsed.value).eq('id', id)
    : await supabase.from('courts').insert(parsed.value);
  if (error) return { error: 'Gagal menyimpan. Pastikan kamu masuk sebagai pengelola.' };
  revalidatePath('/', 'layout');
  redirect('/pengelola/lapangan');
}

export async function toggleCourt(formData: FormData): Promise<void> {
  const id = String(formData.get('id') ?? '');
  const active = formData.get('is_active') === 'true';
  const supabase = await createClient();
  await supabase.from('courts').update({ is_active: active }).eq('id', id);
  revalidatePath('/', 'layout');
}

export async function adminCancel(_: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get('booking_id') ?? '');
  const supabase = await createClient();
  const { error } = await supabase.rpc('cancel_booking', { p_booking_id: id });
  if (error) return { error: error.code === 'P0001' ? error.message : 'Gagal membatalkan.' };
  revalidatePath('/', 'layout');
  return { ok: true };
}
