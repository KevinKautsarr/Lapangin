/** Garis lapangan futsal dari atas: ornamen latar di pita hijau tua. */
export function CourtLines({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 900 320" fill="none" aria-hidden="true" className={className} preserveAspectRatio="xMidYMax meet">
      <g stroke="currentColor" strokeWidth="3">
        <rect x="20" y="20" width="860" height="560" rx="14" />
        <path d="M450 20v560" />
        <circle cx="450" cy="300" r="90" />
        <circle cx="450" cy="300" r="5" fill="currentColor" />
        <path d="M20 170h110a90 90 0 0 1 0 260H20" />
        <path d="M880 170H770a90 90 0 0 0 0 260h110" />
      </g>
    </svg>
  );
}
