import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FACILITIES } from '@/lib/facilities';

describe('FACILITIES', () => {
  it('setiap foto ada filenya di public dan punya teks alternatif', () => {
    for (const { photo } of FACILITIES) {
      if (!photo) continue;
      expect(existsSync(`public${photo.src}`), photo.src).toBe(true);
      expect(photo.alt.length).toBeGreaterThan(10);
    }
  });
});
