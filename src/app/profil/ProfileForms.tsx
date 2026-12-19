'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { FormMessage } from '@/components/FormMessage';
import { PasswordField } from '@/components/PasswordField';
import { btnSolid, field, label, panel } from '@/components/styles';
import { MAX_NAME } from '@/lib/profile-name';
import { changePassword, saveName, type ProfileState } from './actions';

export function NameForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveName, {});
  const value = state.name ?? name;
  return (
    <section aria-labelledby="data-title" className={`${panel} p-4 sm:p-5`}>
      <h2 id="data-title" className="font-bold text-ink">Data diri</h2>
      <form action={action} className="mt-4 space-y-4" noValidate>
        <div>
          <label htmlFor="full_name" className={label}>Nama</label>
          <input
            key={value}
            id="full_name"
            name="full_name"
            defaultValue={value}
            autoComplete="name"
            maxLength={MAX_NAME}
            required
            aria-describedby="full_name-hint"
            className={field}
          />
          <p id="full_name-hint" className="mt-1.5 text-[13px] text-ink-mute">Nama ini dilihat pengelola di jadwal.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Email</p>
          <p className="mt-0.5 break-words text-ink-soft">{email}</p>
        </div>
        {state.error && <FormMessage tone="error">{state.error}</FormMessage>}
        {state.ok && <FormMessage tone="ok">{state.ok}</FormMessage>}
        <Save pending={pending}>Simpan nama</Save>
      </form>
    </section>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ProfileState, FormData>(changePassword, {});
  return (
    <section aria-labelledby="sandi-title" className={`${panel} p-4 sm:p-5`}>
      <h2 id="sandi-title" className="font-bold text-ink">Ganti kata sandi</h2>
      <form action={action} className="mt-4 space-y-4" noValidate>
        <PasswordField name="current" label="Kata sandi sekarang" autoComplete="current-password" />
        <PasswordField name="password" label="Kata sandi baru" autoComplete="new-password" hint="Minimal 8 karakter." />
        {state.error && <FormMessage tone="error">{state.error}</FormMessage>}
        {state.ok && <FormMessage tone="ok">{state.ok}</FormMessage>}
        <Save pending={pending}>Simpan kata sandi</Save>
      </form>
    </section>
  );
}

function Save({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={pending} className={`${btnSolid} w-full sm:w-auto`}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
