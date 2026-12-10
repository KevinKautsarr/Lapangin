import { describe, expect, it } from 'vitest';
import { formatJam, formatRupiah, formatTanggal } from '@/lib/format';

describe('formatRupiah', () => {
  it('memakai titik pemisah ribuan tanpa spasi', () => {
    expect(formatRupiah(150000)).toBe('Rp150.000');
  });
});

describe('formatJam', () => {
  it('menampilkan jam WIB dengan titik', () => {
    expect(formatJam('2026-12-10T12:00:00Z')).toBe('19.00');
  });
});

describe('formatTanggal', () => {
  it('memakai tanggal WIB, bukan UTC', () => {
    // 17.30 UTC tanggal 10 = 00.30 WIB tanggal 11
    expect(formatTanggal('2026-12-10T17:30:00Z')).toBe('Jumat, 11 Des 2026');
  });
});
