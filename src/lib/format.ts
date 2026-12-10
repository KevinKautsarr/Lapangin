const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** 150000 → "Rp150.000" */
export function formatRupiah(n: number): string {
  return `Rp${rupiah.format(n)}`;
}

const tanggal = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** Tanggal WIB, contoh "Kamis, 10 Des 2026". */
export function formatTanggal(isoOrDate: string | Date): string {
  const parts = tanggal.formatToParts(new Date(isoOrDate));
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('weekday')}, ${get('day')} ${get('month').replace('.', '')} ${get('year')}`;
}

const jam = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Jam WIB, contoh "19.00". */
export function formatJam(isoOrDate: string | Date): string {
  return jam.format(new Date(isoOrDate)).replace(':', '.');
}
