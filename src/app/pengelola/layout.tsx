import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentProfile } from '@/lib/supabase/server';
import { AdminTabs } from './AdminTabs';

export default function PengelolaLayout({ children }: LayoutProps<'/pengelola'>) {
  return (
    <main className="flex-1">
      <div className="border-b border-line bg-white">
        <div className="mx-auto w-full max-w-5xl px-4">
          <AdminTabs />
        </div>
      </div>
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8">
        <Suspense fallback={<div className="h-72 animate-pulse rounded-[14px] bg-line/50" aria-hidden />}>
          <Guard>{children}</Guard>
        </Suspense>
      </div>
    </main>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  await connection();
  const profile = await getCurrentProfile();
  if (!profile) redirect('/masuk?next=/pengelola');
  if (profile.role !== 'pengelola') redirect('/');
  return <>{children}</>;
}
