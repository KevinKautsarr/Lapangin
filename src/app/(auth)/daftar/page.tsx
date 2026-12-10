import { Suspense } from 'react';
import type { Metadata } from 'next';
import { safeNext } from '@/lib/safe-next';
import { AuthForm } from '../AuthForm';

export const metadata: Metadata = { title: 'Daftar · Lapangin' };

export default function DaftarPage({ searchParams }: PageProps<'/daftar'>) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-12">
      <h1 className="text-[28px] font-extrabold tracking-tight text-ink">Buat akun</h1>
      <p className="mt-1 mb-6 text-ink-soft">Gratis. Setelah daftar kamu langsung bisa memesan.</p>
      <Suspense fallback={<AuthForm mode="daftar" next="/" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Form({ searchParams }: Pick<PageProps<'/daftar'>, 'searchParams'>) {
  const { next } = await searchParams;
  return <AuthForm mode="daftar" next={safeNext(next)} />;
}
