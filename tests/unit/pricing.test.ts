import { describe, expect, it } from 'vitest';
import { pricePerHour, totalPrice } from '@/lib/booking/pricing';
import { wibHourToDate } from '@/lib/booking/time';

const court = { price_day: 100000, price_night: 150000 };

describe('harga', () => {
  it('jam yang mulai sebelum 17.00 memakai harga siang', () => {
    expect(pricePerHour(court, 16)).toBe(100000);
  });
  it('jam yang mulai 17.00 memakai harga malam', () => {
    expect(pricePerHour(court, 17)).toBe(150000);
  });
  it('booking 16.00–18.00 = siang + malam', () => {
    expect(totalPrice(court, wibHourToDate('2026-12-11', 16), 2)).toBe(250000);
  });
});
