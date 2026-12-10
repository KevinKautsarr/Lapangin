/** Tanda Lapangin: lapangan dari atas, garis tengah dan lingkaran tengah. */
export function CourtMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 22" fill="none" aria-hidden="true" className={className}>
      <rect x="1" y="1" width="30" height="20" rx="3" stroke="currentColor" strokeWidth="1.75" />
      <path d="M16 1v20" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="16" cy="11" r="4" stroke="currentColor" strokeWidth="1.75" />
      <path d="M1 7.5h3.5v7H1M31 7.5h-3.5v7H31" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
