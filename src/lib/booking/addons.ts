import type { ServiceKind, StaffSlot } from '@/lib/types';

export const SERVICE_KINDS: readonly ServiceKind[] = ['wasit', 'fotografer'];

export const SERVICE_LABEL: Record<ServiceKind, string> = {
  wasit: 'Wasit',
  fotografer: 'Fotografer',
};

export interface ServiceOffer {
  kind: ServiceKind;
  pricePerHour: number;
}

/** Layanan yang ditawarkan: punya minimal satu staf aktif. Satu per jenis, wasit dulu. */
export function offers(schedule: StaffSlot[]): ServiceOffer[] {
  return SERVICE_KINDS.flatMap((kind) => {
    const first = schedule.find((s) => s.kind === kind);
    return first ? [{ kind, pricePerHour: first.price_per_hour }] : [];
  });
}

/** Tersedia bila ada satu staf yang kosong di semua jam booking (satu orang sepanjang booking). */
export function isAvailable(schedule: StaffSlot[], kind: ServiceKind, start: number, hours: number): boolean {
  return schedule.some(
    (s) => s.kind === kind && Array.from({ length: hours }, (_, i) => start + i).every((h) => !s.busy_hours.includes(h)),
  );
}

export function addonSubtotal(pricePerHour: number, hours: number): number {
  return pricePerHour * hours;
}
