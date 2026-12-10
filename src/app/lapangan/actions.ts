'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { wibDateString, wibHour } from '@/lib/booking/time';

export interface BookingState {
  error?: string;
}

export async function createBooking(_: BookingState, formData: FormData): Promise<BookingState> {
  const courtId = String(formData.get('court_id') ?? '');
  const startAtIso = String(formData.get('start_at') ?? '');
  const hours = Number(formData.get('hours'));
  const startAt = new Date(startAtIso);
  if (!courtId || Number.isNaN(startAt.getTime()) || !Number.isInteger(hours)) {
    return { error: 'Pilih jam dulu.' };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    const back = `/lapangan/${courtId}?tanggal=${wibDateString(startAt)}&jam=${wibHour(startAt)}`;
    redirect(`/masuk?next=${encodeURIComponent(back)}`);
  }

  const { data, error } = await supabase.rpc('create_booking', {
    p_court_id: courtId,
    p_start_at: startAt.toISOString(),
    p_hours: hours,
  });
  if (error) {
    return { error: error.code === 'P0001' ? error.message : 'Booking gagal. Coba lagi.' };
  }
  redirect(`/booking/${data.id}`);
}
