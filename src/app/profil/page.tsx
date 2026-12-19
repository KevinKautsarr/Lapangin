import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Lock, LogOut } from 'lucide-react';
import { signOut } from '@/app/(auth)/actions';
import { btnQuiet, panel } from '@/components/styles';
import { createClient, getCurrentProfile } from '@/lib/supabase/server';
import { NameForm, PasswordForm } from './ProfileForms';

export const metadata: Metadata = { title: 'Profil · Lapangin' };

export default function ProfilPage() {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-6 sm:py-10">
      <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink">Profil</h1>
      <Suspense fallback={<div className="mt-4 h-96 animate-pulse rounded-[14px] bg-line/50" aria-hidden />}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  await connection();
  const supabase = await createClient();
  const [{ data }, profile] = await Promise.all([supabase.auth.getUser(), getCurrentProfile()]);
  if (!data.user || !profile) redirect('/masuk?next=/profil');
  const email = data.user.email ?? '';

  return (
    <div className="mt-4 space-y-4">
      {data.user.app_metadata.demo ? (
        <section className={`${panel} p-4 sm:p-5`}>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm font-semibold text-ink">Nama</dt>
              <dd className="mt-0.5 text-ink-soft">{profile.full_name ?? 'Belum diisi'}</dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-ink">Email</dt>
              <dd className="mt-0.5 break-words text-ink-soft">{email}</dd>
            </div>
          </dl>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-page px-3 py-2.5 text-sm text-ink-soft">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
            Akun demo dipakai bersama, jadi nama dan kata sandinya dikunci.
          </p>
        </section>
      ) : (
        <>
          <NameForm name={profile.full_name ?? ''} email={email} />
          <PasswordForm />
        </>
      )}
      <form action={signOut}>
        <button type="submit" className={`${btnQuiet} w-full`}>
          <LogOut className="size-4 text-ink-mute" aria-hidden />
          Keluar
        </button>
      </form>
    </div>
  );
}
