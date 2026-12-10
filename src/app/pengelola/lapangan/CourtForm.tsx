'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { CircleAlert, Loader2 } from 'lucide-react';
import type { Court } from '@/lib/types';
import { btnQuiet, btnSolid, field, label, panel } from '@/components/styles';
import { saveCourt, type FormState } from '../actions';

export function CourtForm({ court }: { court?: Court }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCourt, {});
  return (
    <form action={action} className={`${panel} space-y-4 p-5`} noValidate>
      <h2 className="text-lg font-bold text-ink">{court ? `Ubah ${court.name}` : 'Tambah lapangan'}</h2>
      {court && <input type="hidden" name="id" value={court.id} />}
      <div>
        <label htmlFor="name" className={label}>Nama</label>
        <input id="name" name="name" defaultValue={court?.name} required className={field} placeholder="Lapangan D – Vinyl" />
      </div>
      <div>
        <label htmlFor="description" className={label}>Deskripsi <span className="font-normal text-ink-mute">(opsional)</span></label>
        <input id="description" name="description" defaultValue={court?.description ?? ''} className={field} placeholder="Lantai vinyl, ada tribun kecil." />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="price_day" className={label}>Harga siang /jam</label>
          <input id="price_day" name="price_day" inputMode="numeric" defaultValue={court?.price_day} required className={`${field} tabular`} placeholder="120000" />
        </div>
        <div>
          <label htmlFor="price_night" className={label}>Harga malam /jam</label>
          <input id="price_night" name="price_night" inputMode="numeric" defaultValue={court?.price_night} required className={`${field} tabular`} placeholder="150000" />
        </div>
      </div>
      <p className="text-[13px] text-ink-mute">Harga malam berlaku mulai 17.00. Mengubah harga tidak mengubah booking yang sudah ada.</p>
      {state.error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={btnSolid}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {court ? 'Simpan perubahan' : 'Tambah lapangan'}
        </button>
        {court && <Link href="/pengelola/lapangan" className={btnQuiet}>Batal</Link>}
      </div>
    </form>
  );
}
