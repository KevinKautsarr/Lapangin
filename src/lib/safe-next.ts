/**
 * Hanya path internal yang boleh dipakai untuk ?next=, supaya tidak bisa dipakai redirect ke situs lain.
 * Karakter kontrol dan backslash ditolak: browser membuang tab/baris baru, sehingga "/\t/x" menjadi "//x".
 */
export function safeNext(value: unknown): string {
  const v = typeof value === 'string' ? value : '';
  if (!v.startsWith('/') || v.startsWith('//') || /[\x00-\x1f\x7f\\]/.test(v)) return '/';
  return v;
}
