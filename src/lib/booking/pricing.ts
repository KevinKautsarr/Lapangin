import type { Court } from '@/lib/types';
import { NIGHT_START_HOUR, wibHour } from './time';

type Prices = Pick<Court, 'price_day' | 'price_night'>;

export function pricePerHour(court: Prices, wibHourOfDay: number): number {
  return wibHourOfDay >= NIGHT_START_HOUR ? court.price_night : court.price_day;
}

/** Hanya untuk tampilan; total yang mengikat dihitung oleh create_booking di database. */
export function totalPrice(court: Prices, startAt: Date, hours: number): number {
  const first = wibHour(startAt);
  let sum = 0;
  for (let i = 0; i < hours; i++) sum += pricePerHour(court, first + i);
  return sum;
}
