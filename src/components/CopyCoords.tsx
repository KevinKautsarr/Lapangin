'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** Salin titik koordinat, untuk dibagikan ke teman satu tim. */
export function CopyCoords({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          setDone(false);
        }
      }}
      className="-my-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-primary-ink transition-colors hover:bg-slot-free/60"
    >
      {done ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{done ? 'Tersalin' : 'Salin'}</span>
    </button>
  );
}
