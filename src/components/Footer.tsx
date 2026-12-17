import Link from 'next/link';
import { Clock } from 'lucide-react';
import { CourtMark } from './CourtMark';

/** Kaki halaman ringan: jam buka dan asal projek. Tidak ada klaim alamat atau kontak karangan. */
export function Footer() {
  return (
    <footer className="site-footer border-t border-line bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <CourtMark className="h-[18px] w-7 text-primary" />
          <span className="font-extrabold tracking-tight text-ink">Lapangin</span>
          <span className="inline-flex w-full items-center gap-1.5 sm:w-auto sm:pl-1">
            <Clock className="size-4 text-ink-mute" aria-hidden />
            Buka setiap hari 08.00–23.00 WIB
          </span>
        </div>
        <p>
          Projek portofolio.{' '}
          <Link
            href="https://github.com/KevinKautsarr/Lapangin"
            className="font-semibold text-primary-ink underline underline-offset-2"
          >
            Lihat kodenya di GitHub
          </Link>
        </p>
      </div>
    </footer>
  );
}
