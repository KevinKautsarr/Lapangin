export const MAX_NAME = 60;

/** Rapikan dan periksa nama profil. */
export function parseName(value: unknown): { name: string } | { error: string } {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!name) return { error: 'Isi nama kamu.' };
  if (name.length > MAX_NAME) return { error: `Nama paling panjang ${MAX_NAME} karakter.` };
  return { name };
}
