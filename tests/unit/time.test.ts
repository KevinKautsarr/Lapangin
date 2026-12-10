import { describe, expect, it } from 'vitest';
import { bookableDates, defaultDate, validateBooking, wibDateString, wibHourToDate } from '@/lib/booking/time';

const now = new Date('2026-12-10T07:30:00Z'); // 14.30 WIB

describe('helper WIB', () => {
  it('wibDateString memakai tanggal WIB', () => {
    expect(wibDateString(new Date('2026-12-10T17:30:00Z'))).toBe('2026-12-11');
  });
  it('wibHourToDate mengubah jam WIB ke UTC', () => {
    expect(wibHourToDate('2026-12-11', 8).toISOString()).toBe('2026-12-11T01:00:00.000Z');
  });
  it('bookableDates berisi 14 hari mulai hari ini (WIB)', () => {
    const d = bookableDates(now);
    expect(d).toHaveLength(14);
    expect(d[0]).toBe('2026-12-10');
    expect(d[13]).toBe('2026-12-23');
  });
});

describe('validateBooking', () => {
  it('menolak jam yang sudah dimulai', () => {
    expect(validateBooking(wibHourToDate('2026-12-10', 14), 1, now)).toBe('Jam itu sudah lewat');
  });
  it('menerima jam berikutnya', () => {
    expect(validateBooking(wibHourToDate('2026-12-10', 15), 1, now)).toBeNull();
  });
  it('menolak booking yang melewati jam tutup', () => {
    expect(validateBooking(wibHourToDate('2026-12-11', 22), 3, now)).toBe(
      'Booking harus selesai paling lambat 23.00',
    );
  });
  it('menolak sebelum jam buka', () => {
    expect(validateBooking(wibHourToDate('2026-12-11', 7), 1, now)).toBe('Lapangan buka mulai 08.00');
  });
  it('menolak durasi di luar 1–3 jam', () => {
    expect(validateBooking(wibHourToDate('2026-12-11', 10), 4, now)).toBe('Durasi 1 sampai 3 jam');
    expect(validateBooking(wibHourToDate('2026-12-11', 10), 0, now)).toBe('Durasi 1 sampai 3 jam');
  });
  it('menolak lebih dari 14 hari ke depan', () => {
    expect(validateBooking(wibHourToDate('2026-12-24', 10), 1, now)).toBe(
      'Booking paling jauh 14 hari ke depan',
    );
    expect(validateBooking(wibHourToDate('2026-12-23', 10), 1, now)).toBeNull();
  });
  it('menolak jam yang tidak bulat', () => {
    expect(validateBooking(new Date('2026-12-11T03:30:00Z'), 1, now)).toBe('Booking harus mulai tepat di awal jam');
  });
});

describe('defaultDate', () => {
  it('hari ini selama slot 22.00 belum lewat', () => {
    expect(defaultDate(new Date('2026-12-10T21:59:59+07:00'))).toBe('2026-12-10');
  });
  it('besok mulai 22.00 WIB', () => {
    expect(defaultDate(new Date('2026-12-10T22:00:00+07:00'))).toBe('2026-12-11');
    expect(defaultDate(new Date('2026-12-10T23:30:00+07:00'))).toBe('2026-12-11');
  });
});
