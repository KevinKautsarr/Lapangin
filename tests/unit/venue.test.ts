import { describe, expect, it } from 'vitest';
import { VENUE, coordsLabel, directionsUrl, mapEmbedUrl, openMapUrl } from '@/lib/venue';

describe('venue', () => {
  it('titik lokasi sesuai koordinat lapangan', () => {
    expect(VENUE.lat).toBe(-6.952146606205389);
    expect(VENUE.lng).toBe(110.23580383963973);
  });
  it('tautan peta memakai koordinat yang sama', () => {
    const q = '-6.952146606205389,110.23580383963973';
    expect(directionsUrl()).toBe(`https://www.google.com/maps/dir/?api=1&destination=${q}`);
    expect(openMapUrl()).toBe(`https://www.google.com/maps/search/?api=1&query=${q}`);
    expect(mapEmbedUrl()).toContain(`q=${q}`);
    expect(mapEmbedUrl()).toContain('output=embed');
  });
  it('label koordinat dibulatkan 5 desimal', () => {
    expect(coordsLabel()).toBe('-6.95215, 110.23580');
  });
});
