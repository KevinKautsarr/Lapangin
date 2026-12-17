import { describe, expect, it } from 'vitest';
import { receiptCode, receiptFilename, receiptLines, receiptShareText, whatsappShareUrl } from '@/lib/receipt';

const booking = {
  id: 'b8647b96-640e-4673-8c70-3b1928418550',
  start_at: '2026-12-11T12:00:00Z', // 19.00 WIB
  end_at: '2026-12-11T14:00:00Z', // 21.00 WIB
  total_price: 400000,
  courtName: 'Lapangan A – Vinyl',
  addons: [{ kind: 'wasit' as const, subtotal: 100000 }],
};

describe('bukti pembayaran', () => {
  it('kode booking pendek dari id', () => {
    expect(receiptCode(booking.id)).toBe('LPG-B8647B96');
  });
  it('nama file unduhan memakai kode', () => {
    expect(receiptFilename(booking.id)).toBe('bukti-lapangin-LPG-B8647B96.png');
  });
  it('rincian: sewa lapangan = total dikurangi tambahan', () => {
    expect(receiptLines(booking)).toEqual([
      { label: 'Sewa lapangan · 2 jam', amount: 300000 },
      { label: 'Wasit · 2 jam', amount: 100000 },
    ]);
  });
  it('teks bagikan berisi lapangan, waktu, dan kode', () => {
    const t = receiptShareText(booking);
    expect(t).toContain('Lapangan A – Vinyl');
    expect(t).toContain('Jumat, 11 Des 2026');
    expect(t).toContain('19.00–21.00');
    expect(t).toContain('LPG-B8647B96');
  });
  it('tautan WhatsApp membawa teks yang di-encode', () => {
    expect(whatsappShareUrl('Main jam 19.00 & seru')).toBe('https://wa.me/?text=Main%20jam%2019.00%20%26%20seru');
  });
});
