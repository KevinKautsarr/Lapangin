import { describe, expect, it } from 'vitest';
import { parseServiceForm, parseStaffForm } from '@/lib/staff-form';

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe('parseStaffForm', () => {
  it('nama dan jenis valid', () => {
    expect(parseStaffForm(fd({ name: '  Budi Santoso ', kind: 'wasit' }))).toEqual({ value: { name: 'Budi Santoso', kind: 'wasit' } });
  });
  it('nama kosong ditolak', () => {
    expect(parseStaffForm(fd({ name: '   ', kind: 'wasit' }))).toEqual({ error: 'Isi nama staf.' });
  });
  it('nama lebih dari 60 karakter ditolak', () => {
    expect(parseStaffForm(fd({ name: 'a'.repeat(61), kind: 'wasit' }))).toEqual({ error: 'Nama paling panjang 60 karakter.' });
  });
  it('jenis tidak dikenal ditolak', () => {
    expect(parseStaffForm(fd({ name: 'Budi', kind: 'kiper' }))).toEqual({ error: 'Pilih jenis: wasit atau fotografer.' });
  });
  it('saat mengubah, jenis boleh tidak dikirim', () => {
    expect(parseStaffForm(fd({ name: 'Budi' }), { requireKind: false })).toEqual({ value: { name: 'Budi' } });
  });
});

describe('parseServiceForm', () => {
  it('tarif dengan titik ribuan', () => {
    expect(parseServiceForm(fd({ kind: 'fotografer', price_per_hour: '75.000' }))).toEqual({
      value: { kind: 'fotografer', price_per_hour: 75000 },
    });
  });
  it('tarif nol atau bukan angka ditolak', () => {
    expect(parseServiceForm(fd({ kind: 'wasit', price_per_hour: '0' }))).toEqual({ error: 'Tarif harus angka lebih dari 0.' });
    expect(parseServiceForm(fd({ kind: 'wasit', price_per_hour: 'lima puluh' }))).toEqual({ error: 'Tarif harus angka lebih dari 0.' });
  });
  it('tarif di atas 10 juta ditolak', () => {
    expect(parseServiceForm(fd({ kind: 'wasit', price_per_hour: '10000001' }))).toEqual({ error: 'Tarif paling tinggi Rp10.000.000 per jam.' });
  });
});
