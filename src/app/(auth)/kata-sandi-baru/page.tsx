import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { canRecover } from '@/lib/recovery';
import { NewPasswordForm } from './NewPasswordForm';

export const metadata: Metadata = { title: 'Kata sandi baru · Lapangin' };

export default function KataSandiBaruPage() {
  return (
    <main className="w-full max-w-md rounded-[20px] bg-white p-5 shadow-raised sm:p-8">
      <h1 className="text-[28px] font-extrabold tracking-tight text-ink">Buat kata sandi baru</h1>
      <p className="mt-1 mb-6 text-pretty text-ink-soft">Setelah disimpan, kamu langsung masuk. Perangkat lain akan dikeluarkan.</p>
      <Suspense fallback={<div className="h-44 animate-pulse rounded-[14px] bg-line/50" aria-hidden />}>
        <Guarded />
      </Suspense>
    </main>
  );
}

async function Guarded() {
  await connection();
  if (!(await canRecover())) redirect('/lupa-sandi?gagal=1');
  return <NewPasswordForm />;
}
