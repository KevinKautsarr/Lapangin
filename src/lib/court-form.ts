export interface CourtInput {
  name: string;
  description: string | null;
  price_day: number;
  price_night: number;
}

/** "150.000" atau "150000" → 150000; selain bilangan bulat > 0 → null. */
function parsePrice(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? '').trim().replace(/\./g, '');
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n > 0 && Number.isSafeInteger(n) ? n : null;
}

export function parseCourtForm(fd: FormData): { value: CourtInput } | { error: string } {
  const name = String(fd.get('name') ?? '').trim();
  if (!name) return { error: 'Isi nama lapangan.' };
  const description = String(fd.get('description') ?? '').trim() || null;
  const price_day = parsePrice(fd.get('price_day'));
  if (price_day === null) return { error: 'Harga siang harus angka lebih dari 0.' };
  const price_night = parsePrice(fd.get('price_night'));
  if (price_night === null) return { error: 'Harga malam harus angka lebih dari 0.' };
  return { value: { name, description, price_day, price_night } };
}
