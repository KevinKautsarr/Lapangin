import Link from 'next/link';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Pencil } from 'lucide-react';
import { getAllCourts } from '@/lib/admin-data';
import { formatRupiah } from '@/lib/format';
import { toggleCourt } from '../actions';
import { CourtForm } from './CourtForm';

export const metadata: Metadata = { title: 'Kelola lapangan · Lapangin' };

export default async function LapanganAdminPage({ searchParams }: PageProps<'/pengelola/lapangan'>) {
  await connection();
  const sp = await searchParams;
  const courts = await getAllCourts();
  const editing = typeof sp.ubah === 'string' ? courts.find((c) => c.id === sp.ubah) : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <section aria-labelledby="daftar">
        <h1 id="daftar" className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink">Lapangan</h1>
        <p className="mb-4 text-ink-soft">Lapangan nonaktif tidak tampil di beranda dan tidak bisa dipesan.</p>
        <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-white">
          {courts.map((c) => (
            <li key={c.id} className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 ${c.is_active ? '' : 'bg-page'}`}>
              <div className="min-w-0 flex-1">
                <p className={`font-bold ${c.is_active ? 'text-ink' : 'text-ink-soft'}`}>{c.name}</p>
                <p className="tabular text-sm text-ink-soft">
                  Siang {formatRupiah(c.price_day)} · Malam {formatRupiah(c.price_night)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <form action={toggleCourt}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="is_active" value={String(!c.is_active)} />
                  <button
                    type="submit"
                    role="switch"
                    aria-checked={c.is_active}
                    aria-label={`${c.name} ${c.is_active ? 'aktif' : 'nonaktif'}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink-soft hover:bg-page"
                  >
                    <span className={`relative h-6 w-10 rounded-full transition-colors ${c.is_active ? 'bg-primary' : 'bg-line'}`}>
                      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-[left] ${c.is_active ? 'left-[18px]' : 'left-0.5'}`} />
                    </span>
                    {c.is_active ? 'Aktif' : 'Nonaktif'}
                  </button>
                </form>
                <Link href={`/pengelola/lapangan?ubah=${c.id}`} className="inline-flex size-11 items-center justify-center rounded-xl text-ink-soft hover:bg-page hover:text-ink" aria-label={`Ubah ${c.name}`}>
                  <Pencil className="size-[18px]" aria-hidden />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <CourtForm key={editing?.id ?? 'baru'} court={editing} />
    </div>
  );
}
