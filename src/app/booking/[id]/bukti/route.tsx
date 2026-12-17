import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getBooking, sortAddons } from '@/lib/data';
import { formatJam, formatRupiah, formatTanggal } from '@/lib/format';
import { receiptCode, receiptFilename, receiptHours, receiptLines, type ReceiptData } from '@/lib/receipt';

const W = 1080;
const H = 1350;
const C = {
  dark: '#064E3B',
  primary: '#059669',
  lime: '#A3E635',
  onLime: '#1A2E05',
  ink: '#0F172A',
  soft: '#475569',
  mute: '#64748B',
  line: '#E2E8F0',
  free: '#D1FAE5',
};

/**
 * Bukti pembayaran sebagai gambar PNG (4:5), siap diunduh atau dikirim lewat WhatsApp/Instagram.
 * Hanya booking lunas, dan hanya untuk pemiliknya atau pengelola (dijaga RLS lewat getBooking).
 */
export async function GET(req: Request, ctx: RouteContext<'/booking/[id]/bukti'>) {
  const { id } = await ctx.params;
  const b = await getBooking(id);
  if (!b || b.status !== 'lunas') return new Response('Bukti tidak ditemukan', { status: 404 });

  const data: ReceiptData = {
    id: b.id,
    start_at: b.start_at,
    end_at: b.end_at,
    total_price: b.total_price,
    courtName: b.courts?.name ?? 'Lapangan',
    addons: sortAddons(b.booking_staff).map((a) => ({ kind: a.kind, subtotal: a.subtotal })),
  };
  const asset = (f: string) => readFile(join(process.cwd(), 'assets', f));
  const [extraBold, medium] = await Promise.all([
    asset('PlusJakartaSans-ExtraBold.ttf'),
    asset('PlusJakartaSans-Medium.ttf'),
  ]);
  const download = new URL(req.url).searchParams.has('unduh');

  return new ImageResponse(<Receipt data={data} paidAt={b.paid_at} />, {
    width: W,
    height: H,
    fonts: [
      { name: 'Jakarta', data: extraBold, weight: 800, style: 'normal' },
      { name: 'Jakarta', data: medium, weight: 500, style: 'normal' },
    ],
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${receiptFilename(b.id)}"`,
    },
  });
}

function Receipt({ data, paidAt }: { data: ReceiptData; paidAt: string | null }) {
  const lines = receiptLines(data);
  return (
    <div style={{ width: W, height: H, display: 'flex', flexDirection: 'column', alignItems: 'center', background: C.dark, fontFamily: 'Jakarta', fontWeight: 500, position: 'relative' }}>
      {/* Garis lapangan samar di latar, motif yang sama dengan beranda. */}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        <g fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="3">
          <rect x="60" y="60" width={W - 120} height={H - 120} rx="24" />
          <path d={`M60 ${H / 2}H${W - 60}`} />
          <circle cx={W / 2} cy={H / 2} r="150" />
        </g>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <svg width="54" height="37" viewBox="0 0 32 22" fill="none">
          <rect x="1" y="1" width="30" height="20" rx="3" stroke={C.lime} strokeWidth="1.75" />
          <path d="M16 1v20" stroke={C.lime} strokeWidth="1.75" />
          <circle cx="16" cy="11" r="4" stroke={C.lime} strokeWidth="1.75" />
          <path d="M1 7.5h3.5v7H1M31 7.5h-3.5v7H31" stroke={C.lime} strokeWidth="1.5" />
        </svg>
        <span style={{ fontSize: 40, fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>Lapangin</span>
      </div>

      {/* Tiket */}
      <div style={{ display: 'flex', flexDirection: 'column', width: 920, marginTop: 44, background: 'white', borderRadius: 40, position: 'relative' }}>
        <div style={{ display: 'flex', flexDirection: 'column', padding: '52px 64px 44px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 30, color: C.soft }}>Bukti pembayaran</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: C.lime, color: C.onLime, borderRadius: 999, padding: '10px 24px 10px 18px', fontSize: 28, fontWeight: 800 }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path d="M5 12.5l4.5 4.5L19 7.5" stroke={C.onLime} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Lunas
            </div>
          </div>
          <span style={{ marginTop: 34, fontSize: 28, color: C.mute }}>Total dibayar</span>
          <span style={{ fontSize: 104, lineHeight: 1.05, fontWeight: 800, color: C.dark, letterSpacing: '-0.03em' }}>
            {formatRupiah(data.total_price)}
          </span>
          <span style={{ marginTop: 26, fontSize: 44, lineHeight: 1.15, fontWeight: 800, color: C.ink, letterSpacing: '-0.02em' }}>{data.courtName}</span>

          <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 30, rowGap: 26 }}>
            <Info label="Tanggal" value={formatTanggal(data.start_at)} wide />
            <Info label="Jam" value={`${formatJam(data.start_at)}–${formatJam(data.end_at)} WIB`} />
            <Info label="Durasi" value={`${receiptHours(data)} jam`} />
          </div>
        </div>

        {/* Sobekan tiket: dua lubang di sisi dan garis putus-putus. */}
        <div style={{ display: 'flex', alignItems: 'center', position: 'relative', height: 56 }}>
          <div style={{ position: 'absolute', left: -28, width: 56, height: 56, borderRadius: 999, background: C.dark }} />
          <div style={{ display: 'flex', flex: 1, margin: '0 52px', borderTop: `3px dashed ${C.line}` }} />
          <div style={{ position: 'absolute', right: -28, width: 56, height: 56, borderRadius: 999, background: C.dark }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', padding: '36px 64px 52px' }}>
          {lines.map((l) => (
            <div key={l.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, color: C.soft, marginBottom: 14 }}>
              <span>{l.label}</span>
              <span style={{ color: C.ink }}>{formatRupiah(l.amount)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, background: C.free, borderRadius: 24, padding: '22px 28px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 24, color: C.dark }}>Kode booking</span>
              <span style={{ fontSize: 44, fontWeight: 800, color: C.dark, letterSpacing: '0.02em' }}>{receiptCode(data.id)}</span>
            </div>
            <span style={{ fontSize: 24, color: C.dark, width: 300, textAlign: 'right', lineHeight: 1.35 }}>
              Tunjukkan ke petugas saat datang
            </span>
          </div>
          {paidAt && (
            <span style={{ marginTop: 24, fontSize: 24, color: C.mute }}>
              Dibayar {formatTanggal(paidAt)}, {formatJam(paidAt)} WIB
            </span>
          )}
        </div>
      </div>
      </div>

      <span style={{ marginBottom: 56, fontSize: 24, color: 'rgba(255,255,255,0.7)' }}>
        Projek portofolio · pembayaran simulasi, bukan transaksi nyata
      </span>
    </div>
  );
}

function Info({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: wide ? '100%' : '50%' }}>
      <span style={{ fontSize: 24, color: C.mute }}>{label}</span>
      <span style={{ fontSize: 32, fontWeight: 800, color: C.ink }}>{value}</span>
    </div>
  );
}
