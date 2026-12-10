import { CircleCheck, CircleSlash, Clock, TimerOff } from 'lucide-react';
import type { BookingStatus } from '@/lib/types';

const MAP: Record<BookingStatus, { label: string; cls: string; Icon: typeof Clock }> = {
  menunggu_bayar: { label: 'Menunggu bayar', cls: 'bg-wait text-wait-ink', Icon: Clock },
  lunas: { label: 'Lunas', cls: 'bg-slot-free text-slot-free-ink', Icon: CircleCheck },
  batal: { label: 'Dibatalkan', cls: 'bg-slot-taken text-ink-soft', Icon: CircleSlash },
  kedaluwarsa: { label: 'Kedaluwarsa', cls: 'bg-slot-taken text-ink-soft', Icon: TimerOff },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { label, cls, Icon } = MAP[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
