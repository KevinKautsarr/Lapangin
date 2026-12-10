import 'server-only';
import { connection } from 'next/server';

/** Waktu sekarang untuk Server Component. Menandai render sebagai dinamis lebih dulu. */
export async function serverNow(): Promise<number> {
  await connection();
  return Date.now();
}
