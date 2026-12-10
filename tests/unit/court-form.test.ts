import { describe, expect, it } from 'vitest';
import { parseCourtForm } from '@/lib/court-form';

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  Object.entries(o).forEach(([k, v]) => f.set(k, v));
  return f;
};

describe('parseCourtForm', () => {
  it('menerima data yang sah dan merapikan spasi', () => {
    expect(parseCourtForm(fd({ name: '  Lapangan D ', description: ' Vinyl ', price_day: '120000', price_night: '150.000' }))).toEqual({
      value: { name: 'Lapangan D', description: 'Vinyl', price_day: 120000, price_night: 150000 },
    });
  });
  it('deskripsi kosong menjadi null', () => {
    expect(parseCourtForm(fd({ name: 'A', description: '', price_day: '1000', price_night: '1000' }))).toEqual({
      value: { name: 'A', description: null, price_day: 1000, price_night: 1000 },
    });
  });
  it('nama wajib', () => {
    expect(parseCourtForm(fd({ name: ' ', price_day: '1000', price_night: '1000' }))).toEqual({ error: 'Isi nama lapangan.' });
  });
  it('harga harus bilangan bulat lebih dari 0', () => {
    expect(parseCourtForm(fd({ name: 'A', price_day: '0', price_night: '1000' }))).toEqual({ error: 'Harga siang harus angka lebih dari 0.' });
    expect(parseCourtForm(fd({ name: 'A', price_day: '1000', price_night: 'abc' }))).toEqual({ error: 'Harga malam harus angka lebih dari 0.' });
    expect(parseCourtForm(fd({ name: 'A', price_day: '1000,5', price_night: '1000' }))).toEqual({ error: 'Harga siang harus angka lebih dari 0.' });
  });
});
