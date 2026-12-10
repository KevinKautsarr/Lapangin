'use client';

import { useActionState } from 'react';
import { CircleAlert, Loader2 } from 'lucide-react';
import { btnDanger, btnPrimary } from '@/components/styles';
import { cancelBooking, payBooking, type ActionState } from '../actions';

export function BookingActions({ id, canPay }: { id: string; canPay: boolean }) {
  const [payState, pay, paying] = useActionState<ActionState, FormData>(payBooking, {});
  const [cancelState, cancel, cancelling] = useActionState<ActionState, FormData>(cancelBooking, {});
  const busy = paying || cancelling;
  const error = payState.error ?? cancelState.error;

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      {canPay && (
        <form action={pay}>
          <input type="hidden" name="booking_id" value={id} />
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
            {paying && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Bayar (simulasi)
          </button>
        </form>
      )}
      <form
        action={cancel}
        onSubmit={(e) => {
          if (!confirm('Batalkan booking ini? Jamnya akan terbuka untuk orang lain.')) e.preventDefault();
        }}
      >
        <input type="hidden" name="booking_id" value={id} />
        <button type="submit" disabled={busy} className={`${btnDanger} w-full`}>
          {cancelling && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Batalkan booking
        </button>
      </form>
    </div>
  );
}
