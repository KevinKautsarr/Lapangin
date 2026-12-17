/** Titik lokasi lapangan (satu lokasi, tiga lapangan). Peta memakai Google Maps tanpa API key. */
export const VENUE = {
  lat: -6.952146606205389,
  lng: 110.23580383963973,
} as const;

const q = `${VENUE.lat},${VENUE.lng}`;

/** Rute dari posisi pengguna sekarang; di HP terbuka di aplikasi Google Maps. */
export function directionsUrl(): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

export function openMapUrl(): string {
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function mapEmbedUrl(): string {
  return `https://maps.google.com/maps?q=${q}&z=16&hl=id&output=embed`;
}

export function coordsLabel(): string {
  return `${VENUE.lat.toFixed(5)}, ${VENUE.lng.toFixed(5)}`;
}
