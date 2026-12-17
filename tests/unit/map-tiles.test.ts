import { describe, expect, it } from 'vitest';
import { tileAt, tilesAround } from '@/lib/map-tiles';

describe('peta tile', () => {
  it('titik 0,0 di zoom 1 tepat di tengah dunia', () => {
    expect(tileAt(0, 0, 1)).toEqual({ x: 1, y: 1 });
  });
  it('titik lapangan jatuh di tile 52835/34036 pada zoom 16', () => {
    const t = tileAt(-6.952146606205389, 110.23580383963973, 16);
    expect(Math.floor(t.x)).toBe(52835);
    expect(Math.floor(t.y)).toBe(34036);
  });
  it('tile di sekitar titik: 5×5, posisi relatif terhadap titik dalam piksel', () => {
    const t = tilesAround({ x: 10.25, y: 20.5 }, 2);
    expect(t).toHaveLength(25);
    expect(t[0]).toEqual({ x: 8, y: 18, left: -576, top: -640 });
    expect(t.find((p) => p.x === 10 && p.y === 20)).toEqual({ x: 10, y: 20, left: -64, top: -128 });
  });
});
