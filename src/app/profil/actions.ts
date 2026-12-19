'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient as createPlainClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { TOO_MANY, passwordErrorMessage, passwordProblem } from '@/lib/auth-errors';
import { parseName } from '@/lib/profile-name';

export interface ProfileState {
  error?: string;
  ok?: string;
  /** Isian terakhir, supaya tidak hilang saat ditolak. */
  name?: string;
}

const LOCKED = 'Akun demo dipakai bersama, jadi nama dan kata sandinya dikunci.';

async function currentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/masuk?next=/profil');
  return { supabase, user: data.user };
}

export async function saveName(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const raw = String(formData.get('full_name') ?? '');
  const parsed = parseName(raw);
  if ('error' in parsed) return { error: parsed.error, name: raw };
  const { supabase, user } = await currentUser();
  if (user.app_metadata.demo) return { error: LOCKED };

  const { error } = await supabase.from('profiles').update({ full_name: parsed.name }).eq('id', user.id);
  if (error) return { error: 'Nama gagal disimpan. Coba lagi.', name: raw };
  revalidatePath('/', 'layout');
  return { ok: 'Nama tersimpan.', name: parsed.name };
}

export async function changePassword(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const current = String(formData.get('current') ?? '');
  const password = String(formData.get('password') ?? '');
  if (!current) return { error: 'Isi kata sandi sekarang.' };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const { supabase, user } = await currentUser();
  if (user.app_metadata.demo) return { error: LOCKED };

  // Klien terpisah tanpa cookie: hanya memeriksa kata sandi lama, tidak menyentuh sesi yang sedang dipakai.
  const checker = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const check = await checker.auth.signInWithPassword({ email: user.email!, password: current });
  if (check.error) {
    if (check.error.code === 'over_request_rate_limit') return { error: TOO_MANY };
    if (check.error.code === 'invalid_credentials') return { error: 'Kata sandi sekarang salah.' };
    return { error: passwordErrorMessage(undefined) };
  }

  const { error } = await supabase.auth.updateUser({ password });
  // Juga menutup sesi yang dibuat pemeriksaan di atas.
  await supabase.auth.signOut({ scope: 'others' });
  if (error) return { error: passwordErrorMessage(error.code) };
  return { ok: 'Kata sandi tersimpan. Perangkat lain sudah dikeluarkan.' };
}
