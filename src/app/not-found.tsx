import Link from 'next/link';
import { btnSolid } from '@/components/styles';

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 text-center">
      <p className="tabular text-5xl font-extrabold text-primary-dark">404</p>
      <h1 className="mt-3 text-2xl font-extrabold text-ink">Halaman tidak ditemukan</h1>
      <p className="mt-1 text-ink-soft">Linknya mungkin sudah tidak berlaku, atau lapangannya sudah tidak ada.</p>
      <Link href="/" className={`${btnSolid} mt-6`}>Lihat semua lapangan</Link>
    </main>
  );
}
