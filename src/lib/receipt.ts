import type { ServiceKind } from './types';
import { SERVICE_LABEL } from './booking/addons';
import { formatJam, formatTanggal } from './format';

/** Data yang dibutuhkan bukti pembayaran; tanpa nama atau email penyewa supaya aman dibagikan. */
export interface ReceiptData {
  id: string;
  start_at: string;
  end_at: string;
  total_price: number;
  courtName: string;
  addons: { kind: ServiceKind; subtotal: number }[];
}

const HOUR_MS = 60 * 60 * 1000;

/** "LPG-B8647B96": cukup pendek untuk dibacakan ke petugas. */
export function receiptCode(id: string): string {
  return `LPG-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

export function receiptFilename(id: string): string {
  return `bukti-lapangin-${receiptCode(id)}.png`;
}

export function receiptHours(b: Pick<ReceiptData, 'start_at' | 'end_at'>): number {
  return Math.round((Date.parse(b.end_at) - Date.parse(b.start_at)) / HOUR_MS);
}

export function receiptLines(b: ReceiptData): { label: string; amount: number }[] {
  const hours = receiptHours(b);
  const addonSum = b.addons.reduce((s, a) => s + a.subtotal, 0);
  return [
    { label: `Sewa lapangan · ${hours} jam`, amount: b.total_price - addonSum },
    ...b.addons.map((a) => ({ label: `${SERVICE_LABEL[a.kind]} · ${hours} jam`, amount: a.subtotal })),
  ];
}

export function receiptShareText(b: ReceiptData): string {
  return [
    `Booking futsal sudah lunas di Lapangin.`,
    `${b.courtName}`,
    `${formatTanggal(b.start_at)}, ${formatJam(b.start_at)}–${formatJam(b.end_at)} WIB`,
    `Kode booking: ${receiptCode(b.id)}`,
  ].join('\n');
}

/** Pilih kontak sendiri di WhatsApp; teksnya sudah terisi. */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
