'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';

export interface AuthState {
  error?: string;
}

import { safeNext } from '@/lib/safe-next';
import { TOO_MANY, passwordErrorMessage, passwordProblem, signUpErrorMessage } from '@/lib/auth-errors';
import { RECOVERY_COOKIE, canRecover } from '@/lib/recovery';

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
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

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

export interface ResetState {
  error?: string;
  email?: string;
  sent?: boolean;
}

/** Kirim tautan reset. Jawabannya sama untuk email terdaftar maupun tidak, supaya tidak bisa dipakai menebak akun. */
export async function requestReset(_: ResetState, formData: FormData): Promise<ResetState> {
  const email = String(formData.get('email') ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return { email, error: 'Isi email yang benar.' };
  const demo = [process.env.NEXT_PUBLIC_DEMO_PENYEWA_EMAIL, process.env.NEXT_PUBLIC_DEMO_PENGELOLA_EMAIL];
  if (demo.includes(email.toLowerCase())) {
    return { email, error: 'Akun demo tidak perlu kata sandi. Pakai tombol akun demo di halaman masuk.' };
  }

  const h = await headers();
  const origin = h.get('origin') ?? `https://${h.get('host')}`;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/konfirmasi` });
  if (error?.code === 'over_email_send_rate_limit' || error?.code === 'over_request_rate_limit') return { email, error: TOO_MANY };
  if (error && (error.status ?? 500) >= 500) return { email, error: 'Email gagal dikirim. Coba lagi sebentar lagi.' };
  return { email, sent: true };
}

/** Simpan kata sandi baru setelah membuka tautan reset. */
export async function saveNewPassword(_: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get('password') ?? '');
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (!(await canRecover())) redirect('/lupa-sandi?gagal=1');

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: passwordErrorMessage(error.code) };

  // Perangkat lain yang mungkin masih masuk dengan kata sandi lama ikut dikeluarkan.
  await supabase.auth.signOut({ scope: 'others' });
  (await cookies()).delete(RECOVERY_COOKIE);
  revalidatePath('/', 'layout');
  redirect('/?sandi=baru');
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}
