'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export interface AuthState {
  error?: string;
}

import { safeNext } from '@/lib/safe-next';
import { signUpErrorMessage } from '@/lib/auth-errors';

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { error: 'Isi email dan kata sandi.' };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: 'Email atau kata sandi salah.' };

  revalidatePath('/', 'layout');
  redirect(safeNext(formData.get('next')));
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = String(formData.get('full_name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!fullName) return { error: 'Isi nama kamu.' };
  if (!email) return { error: 'Isi email.' };
  if (password.length < 8) return { error: 'Kata sandi minimal 8 karakter.' };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) return { error: signUpErrorMessage(error.code) };
  if (!data.session) return { error: 'Cek email kamu untuk konfirmasi akun, lalu masuk.' };

  revalidatePath('/', 'layout');
  redirect(safeNext(formData.get('next')));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}
