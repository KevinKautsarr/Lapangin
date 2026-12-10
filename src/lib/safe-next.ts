/** Hanya path internal yang boleh dipakai untuk ?next=, supaya tidak bisa dipakai redirect ke situs lain. */
export function safeNext(value: unknown): string {
  const v = typeof value === 'string' ? value : '';
  if (!v.startsWith('/') || v.startsWith('//') || v.startsWith('/\\')) return '/';
  return v;
}
