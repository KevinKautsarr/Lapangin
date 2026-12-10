import { describe, expect, it } from 'vitest';
import { activeAddons, addonSubtotal, isAvailable, offers, rejectedKind } from '@/lib/booking/addons';
import type { StaffSlot } from '@/lib/types';

const s = (kind: StaffSlot['kind'], slot: number, busy: number[], price = kind === 'wasit' ? 50000 : 75000): StaffSlot => ({
  kind,
  price_per_hour: price,
  slot,
  busy_hours: busy,
});

describe('isAvailable', () => {
  it('dua wasit kosong di jam berbeda tidak cukup untuk booking 2 jam', () => {
    const schedule = [s('wasit', 1, [20]), s('wasit', 2, [19])];
    expect(isAvailable(schedule, 'wasit', 19, 2)).toBe(false);
    expect(isAvailable(schedule, 'wasit', 19, 1)).toBe(true);
    expect(isAvailable(schedule, 'wasit', 20, 1)).toBe(true);
  });

  it('satu wasit kosong sepanjang booking cukup', () => {
    const schedule = [s('wasit', 1, [19, 20]), s('wasit', 2, [10])];
    expect(isAvailable(schedule, 'wasit', 19, 3)).toBe(true);
  });

  it('jenis tanpa staf tidak tersedia', () => {
    expect(isAvailable([s('wasit', 1, [])], 'fotografer', 10, 1)).toBe(false);
  });
});

describe('offers', () => {
  it('satu tawaran per jenis, wasit dulu lalu fotografer', () => {
    const schedule = [s('fotografer', 1, []), s('wasit', 1, []), s('wasit', 2, [])];
    expect(offers(schedule)).toEqual([
      { kind: 'wasit', pricePerHour: 50000 },
      { kind: 'fotografer', pricePerHour: 75000 },
    ]);
  });

  it('kosong bila tidak ada staf', () => {
    expect(offers([])).toEqual([]);
  });
});

describe('addonSubtotal', () => {
  it('tarif dikali jam', () => {
    expect(addonSubtotal(50000, 3)).toBe(150000);
  });
});

describe('rejectedKind', () => {
  it('mengenali layanan yang penuh atau tidak tersedia dari pesan server', () => {
    expect(rejectedKind('Wasit sudah penuh di jam itu')).toBe('wasit');
    expect(rejectedKind('Fotografer sudah penuh di jam itu')).toBe('fotografer');
    expect(rejectedKind('Layanan itu sedang tidak tersedia')).toBe('semua');
  });
  it('pesan lain bukan soal tambahan', () => {
    expect(rejectedKind('Jam itu baru saja dipesan orang lain')).toBeNull();
    expect(rejectedKind(undefined)).toBeNull();
  });
});

describe('activeAddons', () => {
  const list = [{ kind: 'wasit' as const, price_per_hour: 50000, subtotal: 50000, staff: { name: 'Budi' } }];
  it('tampil untuk booking lunas dan menunggu bayar', () => {
    expect(activeAddons('lunas', list)).toHaveLength(1);
    expect(activeAddons('menunggu_bayar', list)).toHaveLength(1);
  });
  it('tidak tampil sebagai bertugas untuk booking batal atau kedaluwarsa', () => {
    expect(activeAddons('batal', list)).toEqual([]);
    expect(activeAddons('kedaluwarsa', list)).toEqual([]);
  });
});
