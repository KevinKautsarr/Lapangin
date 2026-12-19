'use client';

import { useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { chipTanggal } from '@/lib/format';

interface Props {
  dates: string[];
  tanggal: string;
  today: string;
  /** Alamat halaman tanpa query; tanggal ditambahkan sebagai ?tanggal=. */
  path: string;
  className?: string;
}

/** Deret chip 14 tanggal yang bisa digeser. */
export function DateStrip({ dates, tanggal, today, path, className = '' }: Props) {
  const strip = useRef<HTMLOListElement>(null);
  // Tanggal terpilih selalu terlihat; hanya deretnya yang digeser, bukan halamannya.
  useLayoutEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>('[aria-current=date]');
    if (!el || !on) return;
    const a = el.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) el.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }, [tanggal]);

  return (
    <ol ref={strip} className={`flex gap-1.5 overflow-x-auto [scrollbar-width:none]! ${className}`}>
      {dates.map((d) => {
        const c = chipTanggal(d);
        const active = d === tanggal;
        return (
          <li key={d}>
            <Link
              href={`${path}?tanggal=${d}`}
              scroll={false}
              aria-current={active ? 'date' : undefined}
              className={`flex w-14 flex-col items-center rounded-xl border py-1.5 transition-colors ${
                active ? 'border-primary-dark bg-primary-dark text-white' : 'border-line bg-white text-ink hover:border-primary/50'
              }`}
            >
              <span className={`text-xs font-semibold ${active ? 'text-white/75' : 'text-ink-mute'}`}>
                {d === today ? 'Hari ini' : c.hari}
              </span>
              <span className="tabular text-lg leading-tight font-extrabold">{c.tgl}</span>
              <span className={`text-[11px] font-medium ${active ? 'text-white/75' : 'text-ink-mute'}`}>{c.bln}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
