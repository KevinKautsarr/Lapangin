/** Matematika tile peta Web Mercator (standar OpenStreetMap), untuk peta statis tanpa iframe. */
export const TILE = 256;

/** Posisi tile pecahan untuk lat/lng di zoom z. */
export function tileAt(lat: number, lng: number, z: number): { x: number; y: number } {
  const n = 2 ** z;
  const r = (lat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n,
  };
}

/** Tile (2r+1)² di sekitar titik; left/top = jarak sudut kiri-atas tile dari titik, dalam piksel CSS. */
export function tilesAround(center: { x: number; y: number }, r: number) {
  const cx = Math.floor(center.x);
  const cy = Math.floor(center.y);
  const out: { x: number; y: number; left: number; top: number }[] = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      out.push({ x, y, left: (x - center.x) * TILE, top: (y - center.y) * TILE });
    }
  }
  return out;
}
