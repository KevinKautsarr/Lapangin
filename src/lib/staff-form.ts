import { SERVICE_KINDS } from '@/lib/booking/addons';
import type { ServiceKind } from '@/lib/types';

const MAX_PRICE = 10_000_000;

function parseKind(v: FormDataEntryValue | null): ServiceKind | null {
  const s = String(v ?? '');
  return (SERVICE_KINDS as readonly string[]).includes(s) ? (s as ServiceKind) : null;
}

export function parseStaffForm(
  fd: FormData,
  opts: { requireKind?: boolean } = {},
): { value: { name: string; kind?: ServiceKind } } | { error: string } {
  const name = String(fd.get('name') ?? '').trim();
  if (!name) return { error: 'Isi nama staf.' };
  if (name.length > 60) return { error: 'Nama paling panjang 60 karakter.' };
  if (opts.requireKind === false) return { value: { name } };
  const kind = parseKind(fd.get('kind'));
  if (!kind) return { error: 'Pilih jenis: wasit atau fotografer.' };
  return { value: { name, kind } };
}

export function parseServiceForm(
  fd: FormData,
): { value: { kind: ServiceKind; price_per_hour: number } } | { error: string } {
  const kind = parseKind(fd.get('kind'));
  if (!kind) return { error: 'Layanan tidak dikenal.' };
  const s = String(fd.get('price_per_hour') ?? '').trim().replace(/\./g, '');
  const n = /^\d+$/.test(s) ? Number(s) : 0;
  if (!(n > 0)) return { error: 'Tarif harus angka lebih dari 0.' };
  if (n > MAX_PRICE) return { error: 'Tarif paling tinggi Rp10.000.000 per jam.' };
  return { value: { kind, price_per_hour: n } };
}
