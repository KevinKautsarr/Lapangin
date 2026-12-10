import Link from 'next/link';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Pencil } from 'lucide-react';
import { getAllStaff, getServices } from '@/lib/admin-data';
import { SERVICE_LABEL } from '@/lib/booking/addons';
import { SERVICE_ICON, ServiceTag } from '@/components/ServiceTag';
import { SwitchTrack } from '@/components/SwitchTrack';
import { toggleService, toggleStaff } from '../actions';
import { ServicePriceForm, StaffForm } from './StaffForms';

export const metadata: Metadata = { title: 'Staf · Lapangin' };

const switchBtn =
  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink-soft hover:bg-page';

export default async function StafPage({ searchParams }: PageProps<'/pengelola/staf'>) {
  await connection();
  const sp = await searchParams;
  const [services, staff] = await Promise.all([getServices(), getAllStaff()]);
  const editing = typeof sp.ubah === 'string' ? staff.find((s) => s.id === sp.ubah) : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="space-y-8">
        <section aria-labelledby="layanan">
          <h1 id="layanan" className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-ink">Layanan tambahan</h1>
          <p className="mb-4 text-ink-soft">
            Penyewa bisa menambah layanan saat booking. Sistem menugaskan staf aktif yang kosong di jam itu.
          </p>
          <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-white">
            {services.map((s) => {
              const Icon = SERVICE_ICON[s.kind];
              const count = staff.filter((x) => x.kind === s.kind && x.is_active).length;
              return (
                <li key={s.kind} className={`space-y-3 px-4 py-4 ${s.is_active ? '' : 'bg-page'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slot-free text-slot-free-ink">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-bold text-ink">{SERVICE_LABEL[s.kind]}</h2>
                        <p className="text-sm text-ink-soft">
                          {count > 0 ? `${count} staf aktif` : 'Belum ada staf aktif, jadi belum ditawarkan.'}
                        </p>
                      </div>
                    </div>
                    <form action={toggleService}>
                      <input type="hidden" name="kind" value={s.kind} />
                      <input type="hidden" name="is_active" value={String(!s.is_active)} />
                      <button type="submit" role="switch" aria-checked={s.is_active} aria-label={`Tawarkan ${SERVICE_LABEL[s.kind]}`} className={switchBtn}>
                        <SwitchTrack on={s.is_active} />
                        {s.is_active ? 'Ditawarkan' : 'Tidak ditawarkan'}
                      </button>
                    </form>
                  </div>
                  <ServicePriceForm kind={s.kind} price={s.price_per_hour} />
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="daftar-staf">
          <h2 id="daftar-staf" className="text-xl font-extrabold tracking-[-0.01em] text-ink">Staf</h2>
          <p className="mb-4 text-ink-soft">Staf nonaktif tidak mendapat tugas baru. Tugas yang sudah dipesan tetap berlaku.</p>
          {staff.length === 0 ? (
            <p className="rounded-[14px] border border-dashed border-line bg-white px-4 py-6 text-center text-ink-soft">
              Belum ada staf. Tambahkan wasit atau fotografer lewat form.
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-white">
              {staff.map((s) => (
                <li key={s.id} className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 ${s.is_active ? '' : 'bg-page'}`}>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-bold ${s.is_active ? 'text-ink' : 'text-ink-soft'}`}>{s.name}</p>
                    <div className="mt-1">
                      <ServiceTag kind={s.kind} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <form action={toggleStaff}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="is_active" value={String(!s.is_active)} />
                      <button type="submit" role="switch" aria-checked={s.is_active} aria-label={`${s.name} ${s.is_active ? 'aktif' : 'nonaktif'}`} className={switchBtn}>
                        <SwitchTrack on={s.is_active} />
                        {s.is_active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </form>
                    <Link
                      href={`/pengelola/staf?ubah=${s.id}`}
                      className="inline-flex size-11 items-center justify-center rounded-xl text-ink-soft hover:bg-page hover:text-ink"
                      aria-label={`Ubah ${s.name}`}
                    >
                      <Pencil className="size-[18px]" aria-hidden />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <StaffForm key={editing?.id ?? 'baru'} staff={editing} />
    </div>
  );
}
