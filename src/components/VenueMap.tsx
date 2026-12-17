import { TILE, tileAt, tilesAround } from '@/lib/map-tiles';
import { VENUE, openMapUrl } from '@/lib/venue';

const ZOOM = 16;
const center = tileAt(VENUE.lat, VENUE.lng, ZOOM);
// 5×5 tile (1280px) cukup menutup kotak peta terbesar di laptop; titik lapangan selalu di tengah.
const tiles = tilesAround(center, 2);
// Tile OpenStreetMap standar (tanpa API key; wajib mencantumkan atribusi).
const tileUrl = (x: number, y: number) => `https://tile.openstreetmap.org/${ZOOM}/${x}/${y}.png`;

/**
 * Peta statis dari tile, bukan iframe: ukurannya murni CSS, jadi selalu penuh di semua layar
 * (iframe Google bisa terkunci kecil saat ukuran layar berubah setelah dimuat). Ketuk untuk buka Google Maps.
 */
export function VenueMap({ className = '' }: { className?: string }) {
  return (
    <div className={`relative isolate overflow-hidden bg-[#f3f1ec] ${className}`}>
      <a
        href={openMapUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Buka lokasi Lapangin di Google Maps"
        className="group absolute inset-0 block"
      >
        {/* Warna peta dilembutkan supaya serasi dengan halaman; pin tetap berwarna penuh. */}
        <div className="absolute top-1/2 left-1/2 saturate-[.55] contrast-[.95] brightness-[1.03]" aria-hidden>
          {tiles.map((t) => (
            // eslint-disable-next-line @next/next/no-img-element -- tile peta eksternal, sudah berukuran tetap
            <img
              key={`${t.x}-${t.y}`}
              src={tileUrl(t.x, t.y)}
              alt=""
              width={TILE}
              height={TILE}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute max-w-none select-none"
              style={{ left: t.left, top: t.top, width: TILE, height: TILE }}
            />
          ))}
        </div>

        {/* Pin Lapangin: ujung pin tepat di titik koordinat. */}
        <span className="absolute top-1/2 left-1/2 size-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/25 motion-safe:animate-ping" aria-hidden />
        <span className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-dark ring-4 ring-white" aria-hidden />
        <span className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-[calc(100%+14px)] flex-col items-center" aria-hidden>
          <span className="flex items-center gap-2 rounded-full bg-primary-dark py-1.5 pr-3.5 pl-2 text-sm font-bold whitespace-nowrap text-white shadow-raised">
            <svg viewBox="0 0 32 22" fill="none" className="h-[14px] w-5">
              <rect x="1" y="1" width="30" height="20" rx="3" stroke="var(--color-lime)" strokeWidth="2" />
              <path d="M16 1v20" stroke="var(--color-lime)" strokeWidth="2" />
              <circle cx="16" cy="11" r="4" stroke="var(--color-lime)" strokeWidth="2" />
            </svg>
            Lapangin
          </span>
          <span className="-mt-1 size-3 rotate-45 bg-primary-dark" />
        </span>

        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-card transition-colors group-hover:text-primary-ink">
          Ketuk untuk buka di Google Maps
        </span>
      </a>

      <p className="absolute right-0 bottom-0 rounded-tl-lg bg-white/85 px-2 py-0.5 text-[10px] text-ink-soft">
        ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">
          Kontributor OpenStreetMap
        </a>
      </p>
    </div>
  );
}
