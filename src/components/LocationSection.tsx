import { Clock, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { CONTACT, coordsLabel, directionsUrl, instagramUrl, mapEmbedUrl, openMapUrl, whatsappChatUrl } from '@/lib/venue';
import { InstagramIcon, WhatsAppIcon } from './BrandIcons';
import { btnQuiet } from './styles';
import { CopyCoords } from './CopyCoords';

/** Lokasi lapangan: peta di kanan (laptop) atau di atas (HP), cara ke sana di sisi lain. */
export function LocationSection() {
  return (
    <section id="lokasi" aria-labelledby="lokasi-title" className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 pb-16 lg:pb-20">
      <div className="overflow-hidden rounded-[20px] border border-line bg-white shadow-card lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Tinggi pasti (bukan aspect-ratio + absolute) supaya peta Google tidak terkunci di ukuran kecil saat dimuat. */}
        <div className="relative h-[300px] bg-slot-free sm:h-[360px] lg:order-2 lg:h-auto lg:min-h-[440px]">
          <iframe
            width="100%"
            height="100%"
            src={mapEmbedUrl()}
            title="Peta lokasi Lapangin di Google Maps"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-full w-full border-0 lg:absolute lg:inset-0"
            allowFullScreen
          />
        </div>

        <div className="flex flex-col p-5 sm:p-8 lg:order-1">
          <span className="grid size-11 place-items-center rounded-xl bg-slot-free text-primary-ink" aria-hidden>
            <MapPin className="size-5" />
          </span>
          <h2 id="lokasi-title" className="mt-4 text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink text-balance sm:text-3xl">
            Datang ke lapangan
          </h2>
          <p className="mt-2 max-w-[42ch] text-pretty text-ink-soft">
            Satu lokasi, tiga lapangan. Buka petunjuk arah dari tempatmu sekarang, atau kirim titiknya ke teman satu tim.
          </p>

          <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
            <div className="flex items-center gap-3 py-3">
              <dt className="sr-only">Jam buka</dt>
              <Clock className="size-[18px] shrink-0 text-ink-mute" aria-hidden />
              <dd className="text-ink">Buka setiap hari 08.00–23.00 WIB</dd>
            </div>
            <div className="flex items-center gap-3 py-3">
              <dt className="sr-only">Titik peta</dt>
              <MapPin className="size-[18px] shrink-0 text-ink-mute" aria-hidden />
              <dd className="tabular flex flex-1 items-center justify-between gap-2 text-ink">
                {coordsLabel()}
                <CopyCoords text={coordsLabel()} />
              </dd>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <dt className="text-ink-soft">Tanya dulu?</dt>
              <dd className="flex flex-wrap gap-2">
                <a href={whatsappChatUrl('Halo, saya mau tanya soal lapangan di Lapangin.')} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink transition-colors hover:border-ink-mute/40 hover:bg-page">
                  <WhatsAppIcon className="size-4 text-whatsapp" />
                  WhatsApp
                </a>
                <a href={instagramUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink transition-colors hover:border-ink-mute/40 hover:bg-page">
                  <InstagramIcon className="size-4 text-instagram" />
                  @{CONTACT.instagram}
                </a>
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row lg:mt-auto lg:flex-col lg:pt-6">
            <a
              href={directionsUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-primary-dark px-5 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-primary-ink active:translate-y-px"
            >
              <Navigation className="size-[18px]" aria-hidden />
              Petunjuk arah
            </a>
            <a href={openMapUrl()} target="_blank" rel="noopener noreferrer" className={`${btnQuiet} min-h-12 flex-1`}>
              Buka di Google Maps
              <ExternalLink className="size-4 text-ink-mute" aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
