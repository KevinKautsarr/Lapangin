import Image from 'next/image';
import { FACILITIES } from '@/lib/facilities';

/** Fasilitas: yang punya foto menjadi galeri, sisanya baris daftar di bawahnya. */
export function FacilitiesSection() {
  const photos = FACILITIES.flatMap((f) => (f.photo ? [{ ...f, photo: f.photo }] : []));
  const rest = FACILITIES.filter((f) => !f.photo);

  return (
    <section id="fasilitas" aria-labelledby="fasilitas-title" className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 pb-16 lg:pb-20">
      <h2 id="fasilitas-title" className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-balance text-ink sm:text-3xl">
        Fasilitas di lokasi
      </h2>
      <p className="mt-2 max-w-[52ch] text-pretty text-ink-soft">Dipakai bersama oleh ketiga lapangan.</p>

      {photos.length > 0 && (
        // HP: digeser ke samping supaya fotonya tetap besar. Layar lebar: kisi.
        <ul
          tabIndex={0}
          aria-label="Foto fasilitas"
          className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none]! sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-4 sm:gap-y-7 sm:overflow-visible sm:px-0 lg:grid-cols-3"
        >
          {photos.map((f) => (
            <li key={f.name} className="w-[78%] shrink-0 snap-start sm:w-auto">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-line/60">
                <Image
                  src={f.photo.src}
                  alt={f.photo.alt}
                  fill
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 78vw"
                  className="object-cover"
                />
              </div>
              <p className="mt-3 font-bold text-ink">{f.name}</p>
              <p className="text-sm text-ink-soft">{f.detail}</p>
            </li>
          ))}
        </ul>
      )}

      {rest.length > 0 && (
        <ul className="mt-6 grid border-t border-line sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
          {rest.map(({ name, detail, icon: Icon }) => (
            <li key={name} className="flex items-start gap-3 border-b border-line py-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary-ink" aria-hidden />
              <div className="min-w-0">
                <p className="font-bold text-ink">{name}</p>
                <p className="text-sm text-ink-soft">{detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
