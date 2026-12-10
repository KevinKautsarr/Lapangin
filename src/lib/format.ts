const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** 150000 → "Rp150.000" */
export function formatRupiah(n: number): string {
  return `Rp${rupiah.format(n)}`;
}

/** 150000 → "150rb" (untuk ubin jadwal yang sempit) */
export function formatRibu(n: number): string {
  return n % 1000 === 0 ? `${n / 1000}rb` : formatRupiah(n);
}

const tanggal = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function parts(fmt: Intl.DateTimeFormat, d: Date) {
  const p = fmt.formatToParts(d);
  return (t: Intl.DateTimeFormatPartTypes) => (p.find((x) => x.type === t)?.value ?? '').replace('.', '');
}

/** Tanggal WIB, contoh "Kamis, 10 Des 2026". */
export function formatTanggal(isoOrDate: string | Date): string {
  const get = parts(tanggal, new Date(isoOrDate));
  return `${get('weekday')}, ${get('day')} ${get('month')} ${get('year')}`;
}

const tanggalPendek = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** Chip tanggal: { hari: "Kam", tgl: "10", bln: "Des" } untuk tanggal WIB "YYYY-MM-DD". */
export function chipTanggal(date: string): { hari: string; tgl: string; bln: string } {
  const get = parts(tanggalPendek, new Date(`${date}T12:00:00+07:00`));
  return { hari: get('weekday'), tgl: get('day'), bln: get('month') };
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

/** 19 → "19.00" */
export function jamLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}.00`;
}
