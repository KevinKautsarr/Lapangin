import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { CalendarCheck, LayoutDashboard, LogIn, LogOut, UserRound } from 'lucide-react';
import { getCurrentProfile } from '@/lib/supabase/server';
import { signOut } from '@/app/(auth)/actions';
import { CourtMark } from './CourtMark';

const navLink =
  'inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white';

export function Header() {
  return (
    <header className="bg-primary-dark text-white">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4">
        <Link href="/" className="-ml-1 flex min-h-11 items-center gap-2.5 rounded-xl px-1 text-lg font-extrabold tracking-tight">
          <CourtMark className="h-[22px] w-8 text-lime" />
          Lapangin
        </Link>
        <Suspense fallback={<div className="h-11 w-24" aria-hidden />}>
          <HeaderNav />
        </Suspense>
      </div>
    </header>
  );
}

async function HeaderNav() {
  await connection();
  const profile = await getCurrentProfile();
  return (
    <nav className="flex items-center gap-1">
      {profile?.role === 'pengelola' && (
        <Link href="/pengelola" className={navLink}>
          <LayoutDashboard className="size-[18px]" aria-hidden />
          <span>Dasbor</span>
        </Link>
      )}
      {profile?.role === 'penyewa' && (
        <Link href="/booking-saya" className={navLink}>
          <CalendarCheck className="size-[18px]" aria-hidden />
          <span>Booking saya</span>
        </Link>
      )}
      {profile ? (
        <>
          <Link href="/profil" className={navLink} aria-label="Profil">
            <UserRound className="size-[18px]" aria-hidden />
            <span className="hidden sm:inline">Profil</span>
          </Link>
          {/* HP: tombol keluar ada di halaman profil. */}
          <form action={signOut} className="hidden sm:block">
            <button className={navLink}>
              <LogOut className="size-[18px]" aria-hidden />
              <span>Keluar</span>
            </button>
          </form>
        </>
      ) : (
        <Link href="/masuk" className={navLink}>
          <LogIn className="size-[18px]" aria-hidden />
          <span>Masuk</span>
        </Link>
      )}
    </nav>
  );
}
