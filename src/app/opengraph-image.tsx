import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Lapangin — booking lapangan futsal, lihat jam kosong dan pesan dari HP';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Gambar pratinjau saat link dibagikan: foto bola di kanan, merek dan kalimat utama di kiri. */
export default async function OpengraphImage() {
  const asset = (f: string) => readFile(join(process.cwd(), 'assets', f));
  const [photo, extraBold, medium] = await Promise.all([
    asset('og-ball.jpg'),
    asset('PlusJakartaSans-ExtraBold.ttf'),
    asset('PlusJakartaSans-Medium.ttf'),
  ]);
  const src = `data:image/jpeg;base64,${photo.toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#064E3B', fontFamily: 'Jakarta', fontWeight: 500 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={1200} height={630} alt="" style={{ position: 'absolute', inset: 0, objectFit: 'cover' }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(6,78,59,0.97) 0%, rgba(6,78,59,0.9) 38%, rgba(6,78,59,0.15) 70%, rgba(6,78,59,0) 100%)',
          }}
        />
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', width: 680 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <svg width="64" height="44" viewBox="0 0 32 22" fill="none">
              <rect x="1" y="1" width="30" height="20" rx="3" stroke="#A3E635" strokeWidth="1.75" />
              <path d="M16 1v20" stroke="#A3E635" strokeWidth="1.75" />
              <circle cx="16" cy="11" r="4" stroke="#A3E635" strokeWidth="1.75" />
              <path d="M1 7.5h3.5v7H1M31 7.5h-3.5v7H31" stroke="#A3E635" strokeWidth="1.5" />
            </svg>
            <span style={{ fontSize: 40, fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>Lapangin</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <span style={{ fontSize: 76, lineHeight: 1.02, fontWeight: 800, color: 'white', letterSpacing: '-0.03em' }}>
              Mau main jam berapa?
            </span>
            <span style={{ fontSize: 30, lineHeight: 1.35, color: 'rgba(255,255,255,0.85)' }}>
              Lihat jam kosong lapangan futsal, pesan 1–3 jam, langsung dari HP.
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Jakarta', data: extraBold, weight: 800, style: 'normal' },
        { name: 'Jakarta', data: medium, weight: 500, style: 'normal' },
      ],
    },
  );
}
