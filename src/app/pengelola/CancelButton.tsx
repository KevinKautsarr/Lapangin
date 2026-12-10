'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { adminCancel, type FormState } from './actions';

export function CancelButton({ id, label }: { id: string; label: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(adminCancel, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Batalkan booking ${label}? Penyewa akan kehilangan jam ini.`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="booking_id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-danger-bg disabled:opacity-60"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Batalkan
      </button>
      {state.error && <p role="alert" className="text-xs font-medium text-danger">{state.error}</p>}
    </form>
  );
}
