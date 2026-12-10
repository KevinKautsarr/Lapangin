'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/** Sisa waktu bayar "mm:dd". Saat habis, halaman dimuat ulang supaya status kedaluwarsa tampil. */
export function Countdown({ until }: { until: string }) {
  const router = useRouter();
  const end = Date.parse(until);
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, end - Date.now());
      setLeft(ms);
      if (ms === 0) {
        clearInterval(id);
        router.refresh();
      }
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => clearInterval(id);
  }, [end, router]);

  if (left === null) return <span className="tabular">--:--</span>;
  const s = Math.ceil(left / 1000);
  const text = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return (
    <span className={`tabular ${s <= 60 ? 'text-danger' : ''}`} role="timer" aria-live="off">
      {text}
    </span>
  );
}
