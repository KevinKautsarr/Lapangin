'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Check, CircleAlert, Loader2 } from 'lucide-react';
import { SERVICE_KINDS, SERVICE_LABEL } from '@/lib/booking/addons';
import type { ServiceKind } from '@/lib/types';
import { SERVICE_ICON } from '@/components/ServiceTag';
import { btnQuiet, btnSolid, field, label, panel } from '@/components/styles';
import { saveService, saveStaff, type FormState } from '../actions';

function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

/** Tarif satu layanan, disimpan di tempat. */
export function ServicePriceForm({ kind, price }: { kind: ServiceKind; price: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveService, {});
  const id = `tarif-${kind}`;
  return (
    <form action={action} className="space-y-2" noValidate>
      <input type="hidden" name="kind" value={kind} />
      <label htmlFor={id} className="sr-only">Tarif {SERVICE_LABEL[kind]} per jam</label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15px] text-ink-mute">Rp</span>
          <input id={id} name="price_per_hour" inputMode="numeric" defaultValue={price} className={`${field} tabular pl-10`} />
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-ink-mute">/jam</span>
        </div>
        <button type="submit" disabled={pending} className={`${btnQuiet} shrink-0`}>
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Simpan
        </button>
      </div>
      {state.ok && !pending && (
        <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-primary-ink">
          <Check className="size-4" aria-hidden /> Tarif tersimpan. Booking lama tidak berubah.
        </p>
      )}
      <ErrorNote message={state.error} />
    </form>
  );
}

/** Tambah staf baru, atau ubah nama staf yang ada (jenisnya tetap). */
export function StaffForm({ staff }: { staff?: { id: string; name: string; kind: ServiceKind } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveStaff, {});
  return (
    <form action={action} className={`${panel} space-y-4 p-5`} noValidate>
      <h2 className="text-lg font-bold text-ink">{staff ? `Ubah ${staff.name}` : 'Tambah staf'}</h2>
      {staff && <input type="hidden" name="id" value={staff.id} />}
      <div>
        <label htmlFor="staff-name" className={label}>Nama</label>
        <input id="staff-name" name="name" defaultValue={staff?.name} maxLength={60} required className={field} placeholder="Budi Santoso" />
      </div>
      {staff ? (
        <p className="text-[13px] text-ink-mute">Jenis: {SERVICE_LABEL[staff.kind]}. Jenis staf tidak bisa diubah.</p>
      ) : (
        <fieldset>
          <legend className={label}>Jenis</legend>
          <div className="grid grid-cols-2 gap-2">
            {SERVICE_KINDS.map((k, i) => {
              const Icon = SERVICE_ICON[k];
              return (
                <label
                  key={k}
                  className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink has-[:checked]:border-primary-ink has-[:checked]:bg-slot-free has-[:checked]:text-slot-free-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
                >
                  <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="sr-only" />
                  <Icon className="size-4" aria-hidden />
                  {SERVICE_LABEL[k]}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      <ErrorNote message={state.error} />
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={btnSolid}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {staff ? 'Simpan perubahan' : 'Tambah staf'}
        </button>
        {staff && <Link href="/pengelola/staf" className={btnQuiet}>Batal</Link>}
      </div>
    </form>
  );
}
