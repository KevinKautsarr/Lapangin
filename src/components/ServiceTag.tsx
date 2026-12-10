import { Camera, Flag } from 'lucide-react';
import { SERVICE_LABEL } from '@/lib/booking/addons';
import type { ServiceKind } from '@/lib/types';

export const SERVICE_ICON: Record<ServiceKind, typeof Flag> = { wasit: Flag, fotografer: Camera };

/** Tanda kecil tambahan pada sebuah booking: ikon + teks, tidak hanya warna. */
export function ServiceTag({ kind }: { kind: ServiceKind }) {
  const Icon = SERVICE_ICON[kind];
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-ink-soft">
      <Icon className="size-3" aria-hidden />
      {SERVICE_LABEL[kind]}
    </span>
  );
}
