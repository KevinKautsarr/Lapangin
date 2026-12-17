import Link from 'next/link';
import { Clock, MapPin } from 'lucide-react';
import { CourtMark } from './CourtMark';
import { InstagramIcon, WhatsAppIcon } from './BrandIcons';
import { instagramUrl, whatsappChatUrl } from '@/lib/venue';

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
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <a href={whatsappChatUrl('Halo, saya mau tanya soal lapangan di Lapangin.')} target="_blank" rel="noopener noreferrer" aria-label="Chat WhatsApp pengelola" className="-m-2 grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-page hover:text-whatsapp">
            <WhatsAppIcon className="size-5" />
          </a>
          <a href={instagramUrl()} target="_blank" rel="noopener noreferrer" aria-label="Instagram Lapangin" className="-m-2 grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-page hover:text-instagram">
            <InstagramIcon className="size-5" />
          </a>
          <Link href="/#lokasi" className="inline-flex items-center gap-1 font-semibold text-ink hover:text-primary-ink">
            <MapPin className="size-4 text-ink-mute" aria-hidden />
            Lokasi
          </Link>
          <span>
          Projek portofolio.{' '}
          <Link
            href="https://github.com/KevinKautsarr/Lapangin"
            className="font-semibold text-primary-ink underline underline-offset-2"
          >
            Lihat kodenya di GitHub
          </Link>
          </span>
        </p>
      </div>
    </footer>
  );
}
