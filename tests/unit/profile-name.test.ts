import { describe, expect, it } from 'vitest';
import { MAX_NAME, parseName } from '@/lib/profile-name';

describe('parseName', () => {
  it('merapikan spasi', () => {
    expect(parseName('  Raka   Pratama ')).toEqual({ name: 'Raka Pratama' });
  });
  it('menolak nama kosong', () => {
    expect(parseName('   ')).toEqual({ error: 'Isi nama kamu.' });
    expect(parseName(null)).toEqual({ error: 'Isi nama kamu.' });
  });
  it('menolak nama yang terlalu panjang', () => {
    expect(parseName('a'.repeat(MAX_NAME))).toEqual({ name: 'a'.repeat(MAX_NAME) });
    expect(parseName('a'.repeat(MAX_NAME + 1))).toEqual({ error: 'Nama paling panjang 60 karakter.' });
  });
});
