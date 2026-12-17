import { describe, expect, it } from 'vitest';
import { CONTACT, VENUE, coordsLabel, directionsUrl, instagramUrl, mapEmbedUrl, openMapUrl, whatsappChatUrl } from '@/lib/venue';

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

describe('kontak', () => {
  it('chat WhatsApp ke nomor pengelola dengan pesan pembuka', () => {
    expect(whatsappChatUrl('Halo')).toBe(`https://wa.me/${CONTACT.whatsapp}?text=Halo`);
    expect(CONTACT.whatsapp).toMatch(/^62\d+$/);
  });
  it('profil Instagram dari nama akun', () => {
    expect(instagramUrl()).toBe(`https://www.instagram.com/${CONTACT.instagram}/`);
  });
});
