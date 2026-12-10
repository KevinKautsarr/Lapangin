import { describe, expect, it } from 'vitest';
import { safeNext } from '@/lib/safe-next';

describe('safeNext', () => {
  it('menerima path internal beserta query', () => {
    expect(safeNext('/lapangan/abc?tanggal=2026-12-11')).toBe('/lapangan/abc?tanggal=2026-12-11');
  });
  it('menolak URL situs lain', () => {
    expect(safeNext('https://jahat.example')).toBe('/');
    expect(safeNext('//jahat.example')).toBe('/');
    expect(safeNext('/\\jahat.example')).toBe('/');
  });
  it('kosong atau bukan string menjadi beranda', () => {
    expect(safeNext(null)).toBe('/');
    expect(safeNext('')).toBe('/');
  });
});
