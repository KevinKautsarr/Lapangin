/**
 * Foto ilustrasi untuk 3 lapangan demo (ID tetap dari scripts/reset-demo.ts).
 * Lapangan yang ditambah pengelola belum punya foto dan tampil tanpa gambar.
 * Sumber: foto ilustrasi dari pemilik projek, dikecilkan ke 1600×1200.
 */
export type CourtPhoto = { src: string; alt: string };

const PHOTOS: Record<string, CourtPhoto> = {
  'a0000000-0000-4000-8000-00000000000a': {
    src: '/courts/a.jpg',
    alt: 'Lantai vinyl hijau mengkilap dengan garis putih dan gawang di ujung lapangan indoor',
  },
  'a0000000-0000-4000-8000-00000000000b': {
    src: '/courts/b.jpg',
    alt: 'Rumput sintetis hijau dengan garis putih dan gawang di ujung lapangan indoor',
  },
  'a0000000-0000-4000-8000-00000000000c': {
    src: '/courts/c.jpg',
    alt: 'Lantai interlock hijau dan abu di bawah atap terbuka, dikelilingi pepohonan',
  },
};

export function courtPhoto(courtId: string): CourtPhoto | null {
  return PHOTOS[courtId] ?? null;
}
