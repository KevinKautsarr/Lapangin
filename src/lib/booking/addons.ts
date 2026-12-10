import type { Booking, ServiceKind, StaffSlot } from '@/lib/types';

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

/**
 * Tambahan yang ditolak server: jenis yang penuh, 'semua' bila layanan dinonaktifkan
 * (pesan server tidak menyebut jenisnya), atau null bila penolakannya bukan soal tambahan.
 */
export function rejectedKind(message: string | undefined): ServiceKind | 'semua' | null {
  if (!message) return null;
  if (message === 'Layanan itu sedang tidak tersedia') return 'semua';
  const kind = SERVICE_KINDS.find((k) => message === `${SERVICE_LABEL[k]} sudah penuh di jam itu`);
  return kind ?? null;
}

/** Staf hanya bertugas selama booking masih berlaku; booking batal/kedaluwarsa sudah melepasnya. */
export function activeAddons<T>(status: Booking['status'], list: T[] | null | undefined): T[] {
  return status === 'lunas' || status === 'menunggu_bayar' ? [...(list ?? [])] : [];
}
