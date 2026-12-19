'use client';

import { useActionState, useRef } from 'react';
import Link from 'next/link';
import { CircleAlert, Loader2 } from 'lucide-react';
import { PasswordField } from '@/components/PasswordField';
import { btnPrimary, btnQuiet, field, label } from '@/components/styles';
import { signIn, signUp, type AuthState } from './actions';

interface Props {
  mode: 'masuk' | 'daftar';
  next: string;
  demo?: { penyewa: string; pengelola: string; password: string };
}

export function AuthForm({ mode, next, demo }: Props) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === 'masuk' ? signIn : signUp, {});
  const formRef = useRef<HTMLFormElement>(null);

  function fillDemo(email: string) {
    const form = formRef.current;
    if (!form || !demo) return;
    (form.elements.namedItem('email') as HTMLInputElement).value = email;
    (form.elements.namedItem('password') as HTMLInputElement).value = demo.password;
    form.requestSubmit();
  }

  const qs = next !== '/' ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <div className="space-y-5">
      <form ref={formRef} action={action} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        {mode === 'daftar' && (
          <div>
            <label htmlFor="full_name" className={label}>Nama</label>
            <input id="full_name" name="full_name" autoComplete="name" required className={field} placeholder="Raka Pratama" />
          </div>
        )}
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" required className={field} placeholder="nama@email.com" />
        </div>
        <PasswordField
          name="password"
          label="Kata sandi"
          autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
          hint={mode === 'daftar' ? 'Minimal 8 karakter.' : undefined}
          aside={
            mode === 'masuk' && (
              <Link href="/lupa-sandi" className="-my-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary-ink hover:underline">
                Lupa kata sandi?
              </Link>
            )
          }
        />

        {state.error && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {mode === 'masuk' ? 'Masuk' : 'Buat akun'}
        </button>

        <p className="text-center text-sm text-ink-soft">
          {mode === 'masuk' ? (
            <>Belum punya akun? <Link href={`/daftar${qs}`} className="font-semibold text-primary-ink underline">Daftar</Link></>
          ) : (
            <>Sudah punya akun? <Link href={`/masuk${qs}`} className="font-semibold text-primary-ink underline">Masuk</Link></>
          )}
        </p>
      </form>

      {demo && (
        <section aria-labelledby="demo-title" className="rounded-xl bg-slot-free/60 p-4">
          <h2 id="demo-title" className="text-[15px] font-bold text-primary-dark">Coba pakai akun demo</h2>
          <p className="mt-1 text-sm text-ink-soft">Langsung masuk tanpa daftar. Data demo bisa direset kapan saja.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" disabled={pending} onClick={() => fillDemo(demo.penyewa)} className={btnQuiet}>
              Sebagai penyewa
            </button>
            <button type="button" disabled={pending} onClick={() => fillDemo(demo.pengelola)} className={btnQuiet}>
              Sebagai pengelola
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
