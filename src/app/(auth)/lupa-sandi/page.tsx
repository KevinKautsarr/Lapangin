import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ResetForm } from './ResetForm';

export const metadata: Metadata = { title: 'Lupa kata sandi · Lapangin' };

export default function LupaSandiPage({ searchParams }: PageProps<'/lupa-sandi'>) {
  return (
    <main className="w-full max-w-md rounded-[20px] bg-white p-5 shadow-raised sm:p-8">
      <Suspense fallback={<ResetForm />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Form({ searchParams }: Pick<PageProps<'/lupa-sandi'>, 'searchParams'>) {
  const { gagal } = await searchParams;
  return <ResetForm expired={gagal === '1'} />;
}
