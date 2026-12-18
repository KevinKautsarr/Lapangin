'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { adminCancel, type FormState } from './actions';

const ASK = {
  online: (label: string) => `Batalkan booking ${label}? Penyewa akan kehilangan jam ini.`,
  manual: (label: string) => `Batalkan booking manual ${label}?`,
  tutup: (label: string) => `Buka lagi ${label}? Penyewa bisa memesannya.`,
};

export function CancelButton({ id, label, kind = 'online' }: { id: string; label: string; kind?: keyof typeof ASK }) {
  const [state, action, pending] = useActionState<FormState, FormData>(adminCancel, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(ASK[kind](label))) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="booking_id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold disabled:opacity-60 ${
          kind === 'tutup' ? 'bg-slot-free text-slot-free-ink hover:bg-slot-free-hover' : 'text-danger hover:bg-danger-bg'
        }`}
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {kind === 'tutup' ? 'Buka lagi' : 'Batalkan'}
      </button>
      {state.error && <p role="alert" className="text-xs font-medium text-danger">{state.error}</p>}
    </form>
  );
}
