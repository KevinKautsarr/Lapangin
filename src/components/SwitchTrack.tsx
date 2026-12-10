/** Tampilan saklar untuk tombol role="switch"; status juga ditulis sebagai teks di sebelahnya. */
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? 'bg-primary' : 'bg-line'}`} aria-hidden>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-[left] motion-reduce:transition-none ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </span>
  );
}
