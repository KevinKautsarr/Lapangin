import { Suspense } from 'react';
import type { Metadata } from 'next';
import { safeNext } from '@/lib/safe-next';
import { AuthForm } from '../AuthForm';

export const metadata: Metadata = { title: 'Masuk · Lapangin' };

const demo = process.env.NEXT_PUBLIC_DEMO_PASSWORD
  ? {
      penyewa: process.env.NEXT_PUBLIC_DEMO_PENYEWA_EMAIL ?? '',
      pengelola: process.env.NEXT_PUBLIC_DEMO_PENGELOLA_EMAIL ?? '',
      password: process.env.NEXT_PUBLIC_DEMO_PASSWORD,
    }
  : undefined;

export default function MasukPage({ searchParams }: PageProps<'/masuk'>) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-12">
      <h1 className="text-[28px] font-extrabold tracking-tight text-ink">Masuk</h1>
      <p className="mt-1 mb-6 text-ink-soft">Masuk untuk memesan dan melihat booking kamu.</p>
      <Suspense fallback={<AuthForm mode="masuk" next="/" demo={demo} />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Form({ searchParams }: Pick<PageProps<'/masuk'>, 'searchParams'>) {
  const { next } = await searchParams;
  return <AuthForm mode="masuk" next={safeNext(next)} demo={demo} />;
}
