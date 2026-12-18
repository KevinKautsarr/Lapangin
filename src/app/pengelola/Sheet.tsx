'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Panel dari bawah di HP, kotak di tengah di laptop. <dialog> asli: fokus terkunci dan Esc menutup. */
export function Sheet({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      aria-labelledby="sheet-title"
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[20px] bg-white text-ink shadow-raised backdrop:bg-ink/50 sm:m-auto sm:max-w-md sm:rounded-[20px]"
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="sheet-title" className="text-lg leading-snug font-bold break-words text-ink">{title}</h2>
            <p className="tabular text-sm text-ink-soft">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Tutup panel"
            className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-ink-soft transition-colors hover:bg-page hover:text-ink"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
