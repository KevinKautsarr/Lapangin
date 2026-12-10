/**
 * Latar halaman jadwal di laptop: lapangan futsal dari atas (motif yang sama dengan tanda Lapangin)
 * di atas garis potongan rumput yang samar. Murni hiasan, tidak terbaca oleh pembaca layar.
 */
export function PitchBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden lg:block"
      style={{
        // Garis potongan rumput: pita selebar 120px, bergantian sangat tipis.
        backgroundImage:
          'repeating-linear-gradient(90deg, color-mix(in oklab, var(--color-primary) 3.5%, transparent) 0 120px, transparent 120px 240px)',
        maskImage: 'linear-gradient(to bottom, black, black 70%, transparent)',
      }}
    >
      <svg
        viewBox="0 0 1400 760"
        fill="none"
        className="absolute top-12 left-1/2 w-[1400px] max-w-none -translate-x-1/2 text-primary/[0.13]"
      >
        <g stroke="currentColor" strokeWidth="2.5">
          {/* Garis luar, garis tengah, lingkaran tengah */}
          <rect x="10" y="10" width="1380" height="740" rx="24" />
          <path d="M700 10v740" />
          <circle cx="700" cy="380" r="120" />
          <circle cx="700" cy="380" r="6" fill="currentColor" />
          {/* Daerah penalti futsal: busur dari kedua tiang */}
          <path d="M10 220h150a160 160 0 0 1 0 320H10" />
          <path d="M1390 220h-150a160 160 0 0 0 0 320h150" />
          <circle cx="210" cy="380" r="6" fill="currentColor" />
          <circle cx="1190" cy="380" r="6" fill="currentColor" />
          {/* Busur sudut */}
          <path d="M10 46a36 36 0 0 0 36-36M1354 10a36 36 0 0 0 36 36M10 714a36 36 0 0 1 36 36M1354 750a36 36 0 0 1 36-36" />
        </g>
      </svg>
    </div>
  );
}
