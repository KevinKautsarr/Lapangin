import { describe, expect, it } from 'vitest';
import { buildIcs, googleCalendarUrl, icsStamp } from '@/lib/calendar';

const ev = {
  id: 'b8647b96-640e-4673-8c70-3b1928418550',
  start_at: '2026-12-17T09:00:00.000Z',
  end_at: '2026-12-17T10:00:00.000Z',
  courtName: 'Lapangan A – Vinyl',
};

describe('kalender', () => {
  it('waktu ICS dalam UTC', () => {
    expect(icsStamp('2026-12-17T09:00:00.000Z')).toBe('20261217T090000Z');
  });
  it('file ICS berisi acara, lokasi, dan pengingat 2 jam', () => {
    const ics = buildIcs(ev, new Date('2026-12-15T00:00:00Z'));
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('UID:b8647b96-640e-4673-8c70-3b1928418550@lapangin\r\n');
    expect(ics).toContain('DTSTART:20261217T090000Z\r\n');
    expect(ics).toContain('DTEND:20261217T100000Z\r\n');
    expect(ics).toContain('SUMMARY:Main futsal di Lapangan A – Vinyl\r\n');
    expect(ics).toContain('GEO:-6.952147;110.235804\r\n');
    expect(ics).toContain('TRIGGER:-PT2H\r\n');
    expect(ics).toContain('LPG-B8647B96');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
  it('koma dan titik koma di teks di-escape', () => {
    const ics = buildIcs({ ...ev, courtName: 'A, B; C' }, new Date(0));
    expect(ics).toContain('SUMMARY:Main futsal di A\\, B\; C\r\n');
  });
  it('tautan Google Kalender', () => {
    const url = new URL(googleCalendarUrl(ev));
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('dates')).toBe('20261217T090000Z/20261217T100000Z');
    expect(url.searchParams.get('text')).toBe('Main futsal di Lapangan A – Vinyl');
  });
});
