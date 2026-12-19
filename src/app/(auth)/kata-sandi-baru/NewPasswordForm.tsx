'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { FormMessage } from '@/components/FormMessage';
import { PasswordField } from '@/components/PasswordField';
import { btnPrimary } from '@/components/styles';
import { saveNewPassword, type AuthState } from '../actions';

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(saveNewPassword, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <PasswordField name="password" label="Kata sandi baru" autoComplete="new-password" hint="Minimal 8 karakter." />
      {state.error && <FormMessage tone="error">{state.error}</FormMessage>}
      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Simpan kata sandi
      </button>
    </form>
  );
}
