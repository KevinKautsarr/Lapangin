'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { parseCourtForm } from '@/lib/court-form';
import { parseSlotForm } from '@/lib/slot-form';
import { parseServiceForm, parseStaffForm } from '@/lib/staff-form';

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

const NOT_ADMIN = 'Gagal menyimpan. Pastikan kamu masuk sebagai pengelola.';

export async function saveService(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseServiceForm(formData);
  if ('error' in parsed) return { error: parsed.error };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('services')
    .update({ price_per_hour: parsed.value.price_per_hour })
    .eq('kind', parsed.value.kind)
    .select('kind');
  if (error || !data?.length) return { error: NOT_ADMIN };
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function toggleService(formData: FormData): Promise<void> {
  const kind = String(formData.get('kind') ?? '');
  const active = formData.get('is_active') === 'true';
  const supabase = await createClient();
  await supabase.from('services').update({ is_active: active }).eq('kind', kind);
  revalidatePath('/', 'layout');
}

export async function saveStaff(_: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get('id') ?? '');
  const parsed = parseStaffForm(formData, { requireKind: !id });
  if ('error' in parsed) return { error: parsed.error };
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from('staff').update({ name: parsed.value.name }).eq('id', id).select('id')
    : await supabase.from('staff').insert(parsed.value).select('id');
  if (error || !data?.length) return { error: NOT_ADMIN };
  revalidatePath('/', 'layout');
  redirect('/pengelola/staf');
}

export async function toggleStaff(formData: FormData): Promise<void> {
  const id = String(formData.get('id') ?? '');
  const active = formData.get('is_active') === 'true';
  const supabase = await createClient();
  await supabase.from('staff').update({ is_active: active }).eq('id', id);
  revalidatePath('/', 'layout');
}

/** Isi jam kosong dengan booking manual atau tutup jam. Aturan akhirnya ada di database. */
export async function fillSlot(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseSlotForm(formData);
  if ('error' in parsed) return { error: parsed.error };
  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_fill_slot', parsed.value);
  if (error) {
    if (error.code === 'PGRST202') return { error: 'Fitur ini menunggu pembaruan database.' };
    return { error: error.code === 'P0001' ? `${error.message}.` : 'Gagal menyimpan. Coba lagi.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function adminCancel(_: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get('booking_id') ?? '');
  const supabase = await createClient();
  const { error } = await supabase.rpc('cancel_booking', { p_booking_id: id });
  if (error) return { error: error.code === 'P0001' ? error.message : 'Gagal membatalkan.' };
  revalidatePath('/', 'layout');
  return { ok: true };
}
