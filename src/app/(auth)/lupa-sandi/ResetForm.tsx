'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Loader2, MailCheck } from 'lucide-react';
import { FormMessage } from '@/components/FormMessage';
import { btnPrimary, btnQuiet, field, label } from '@/components/styles';
import { requestReset, type ResetState } from '../actions';

export function ResetForm({ expired = false }: { expired?: boolean }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(requestReset, {});
  // "Ganti email" menampilkan form lagi tanpa menghapus email yang sudah diketik.
  const [dismissed, setDismissed] = useState<ResetState | null>(null);

  if (state.sent && state !== dismissed) {
    return (
      <div role="status">
        <span className="grid size-11 place-items-center rounded-xl bg-slot-free text-primary-ink" aria-hidden>
          <MailCheck className="size-5" />
        </span>
        <h1 className="mt-4 text-[28px] font-extrabold tracking-tight text-ink">Cek email kamu</h1>
        <p className="mt-1 text-pretty text-ink-soft">
          Kalau <strong className="font-semibold break-words text-ink">{state.email}</strong> terdaftar, tautan untuk membuat kata sandi baru sedang dikirim.
        </p>
        <p className="mt-3 text-sm text-pretty text-ink-soft">
          Buka tautannya di peramban ini juga. Belum masuk? Lihat folder spam.
        </p>
        <div className="mt-6 grid gap-2">
          <Link href="/masuk" className={`${btnPrimary} w-full`}>Kembali ke halaman masuk</Link>
          <button type="button" onClick={() => setDismissed(state)} className={`${btnQuiet} w-full`}>Ganti email atau kirim ulang</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-tight text-ink">Lupa kata sandi</h1>
      <p className="mt-1 mb-6 text-pretty text-ink-soft">Tulis email akunmu. Kami kirim tautan untuk membuat kata sandi baru.</p>
      <form action={action} className="space-y-4" noValidate>
        {expired && !state.error && (
          <FormMessage tone="error">Tautannya sudah tidak berlaku atau dibuka di peramban lain. Minta tautan baru di sini.</FormMessage>
        )}
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            key={state.email}
            defaultValue={state.email}
            required
            className={field}
            placeholder="nama@email.com"
          />
        </div>
        {state.error && <FormMessage tone="error">{state.error}</FormMessage>}
        <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Kirim tautan
        </button>
        <p className="text-center text-sm text-ink-soft">
          Sudah ingat? <Link href="/masuk" className="font-semibold text-primary-ink hover:underline">Masuk</Link>
        </p>
      </form>
    </>
  );
}
