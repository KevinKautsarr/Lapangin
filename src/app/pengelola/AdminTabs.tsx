'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/pengelola', label: 'Booking' },
  { href: '/pengelola/lapangan', label: 'Lapangan' },
  { href: '/pengelola/staf', label: 'Staf' },
  { href: '/pengelola/pemasukan', label: 'Pemasukan' },
] as const;

export function AdminTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Menu pengelola" className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {TABS.map((t) => {
        const active = t.href === '/pengelola' ? path === t.href : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-12 items-center border-b-2 px-3 text-sm font-bold transition-colors ${
              active ? 'border-primary text-primary-dark' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
