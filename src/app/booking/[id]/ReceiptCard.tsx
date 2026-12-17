'use client';

import { useEffect, useState } from 'react';
import { Check, Download, Share2 } from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from '@/components/BrandIcons';
import { btnQuiet, btnSolid } from '@/components/styles';
import { receiptCode, receiptFilename, receiptShareText, whatsappShareUrl, type ReceiptData } from '@/lib/receipt';

/**
 * Bukti pembayaran: pratinjau gambar, unduh, dan bagikan.
 * HP: tombol Bagikan memakai lembar bagi bawaan (bisa ke WhatsApp, Instagram Story, dll.) dengan gambarnya.
 * Laptop/peramban tanpa dukungan berbagi file: Instagram mengunduh gambar lalu membuka Instagram.
 */
export function ReceiptCard({ data }: { data: ReceiptData }) {
  const src = `/booking/${data.id}/bukti`;
  const filename = receiptFilename(data.id);
  const [canShareFile, setCanShareFile] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const probe = new File([''], filename, { type: 'image/png' });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kemampuan peramban hanya bisa dibaca di klien
    setCanShareFile(typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] }));
  }, [filename]);

  async function imageFile(): Promise<File> {
    const res = await fetch(src);
    if (!res.ok) throw new Error('Gagal memuat bukti');
    return new File([await res.blob()], filename, { type: 'image/png' });
  }

  function download() {
    const a = document.createElement('a');
    a.href = `${src}?unduh`;
    a.download = filename;
    a.click();
  }

  async function shareFile() {
    try {
      await navigator.share({ files: [await imageFile()], title: 'Bukti pembayaran Lapangin', text: receiptShareText(data) });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote('Gagal membagikan. Coba unduh gambarnya.');
    }
  }

  async function toInstagram() {
    if (canShareFile) return shareFile();
    download();
    setNote('Gambar diunduh. Unggah dari galeri ke Story atau Feed Instagram.');
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  }

  const social =
    'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[14px] border border-line bg-white px-3 text-sm font-semibold text-ink transition-colors duration-200 hover:border-ink-mute/40 hover:bg-page';

  return (
    <section aria-labelledby="bukti-title" className="mt-5 overflow-hidden rounded-[14px] border border-line bg-white">
      <div className="flex gap-4 p-4">
        <a href={src} target="_blank" rel="noopener" className="group relative block w-24 shrink-0 overflow-hidden rounded-xl bg-primary-dark ring-1 ring-line sm:w-28" aria-label="Lihat bukti pembayaran ukuran penuh">
          {/* eslint-disable-next-line @next/next/no-img-element -- gambar dibuat server per booking, bukan aset statis */}
          <img src={src} alt="" width={1080} height={1350} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100" />
        </a>
        <div className="min-w-0 flex-1">
          <h2 id="bukti-title" className="flex items-center gap-2 font-bold text-ink">
            <span className="grid size-5 place-items-center rounded-full bg-lime text-on-lime" aria-hidden>
              <Check className="size-3.5" strokeWidth={3} />
            </span>
            Bukti pembayaran
          </h2>
          <p className="mt-1 text-sm text-pretty text-ink-soft">
            Simpan atau kirim ke teman satu tim. Kode <span className="tabular font-semibold whitespace-nowrap text-ink">{receiptCode(data.id)}</span>.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`${src}?unduh`} download={filename} className={`${btnSolid} flex-1`}>
              <Download className="size-4" aria-hidden />
              Unduh
            </a>
            {canShareFile && (
              <button type="button" onClick={shareFile} className={`${btnQuiet} flex-1`}>
                <Share2 className="size-4" aria-hidden />
                Bagikan
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2 border-t border-line bg-page px-4 py-3">
        <a href={whatsappShareUrl(receiptShareText(data))} target="_blank" rel="noopener noreferrer" className={social}>
          <WhatsAppIcon className="size-[18px] text-whatsapp" />
          WhatsApp
        </a>
        <button type="button" onClick={toInstagram} className={social}>
          <InstagramIcon className="size-[18px] text-instagram" />
          Instagram
        </button>
      </div>
      {note && (
        <p role="status" className="border-t border-line px-4 py-2.5 text-[13px] text-ink-soft">
          {note}
        </p>
      )}
    </section>
  );
}
