import { getBooking } from '@/lib/data';
import { buildIcs } from '@/lib/calendar';
import { receiptCode } from '@/lib/receipt';

/**
 * File .ics untuk Apple Kalender, Outlook, dan kalender HP.
 * Hanya booking lunas, dan hanya untuk pemiliknya atau pengelola (dijaga RLS lewat getBooking).
 */
export async function GET(_req: Request, ctx: RouteContext<'/booking/[id]/kalender'>) {
  const { id } = await ctx.params;
  const b = await getBooking(id);
  if (!b || b.status !== 'lunas') return new Response('Booking tidak ditemukan', { status: 404 });

  const ics = buildIcs({ id: b.id, start_at: b.start_at, end_at: b.end_at, courtName: b.courts?.name ?? 'Lapangan' });
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="lapangin-${receiptCode(b.id)}.ics"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
