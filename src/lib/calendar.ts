import { receiptCode } from './receipt';
import { VENUE, coordsLabel, directionsUrl } from './venue';

export interface CalendarEvent {
  id: string;
  start_at: string;
  end_at: string;
  courtName: string;
}

/** "20261217T090000Z" */
export function icsStamp(iso: string | Date): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

const title = (e: CalendarEvent) => `Main futsal di ${e.courtName}`;
const details = (e: CalendarEvent) =>
  `Kode booking ${receiptCode(e.id)}. Tunjukkan ke petugas saat datang.\nPetunjuk arah: ${directionsUrl()}`;
const place = () => `Lapangin (${coordsLabel()})`;

function esc(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/** Baris ICS paling panjang 75 byte; sisanya dilipat dengan spasi di awal baris berikutnya (RFC 5545). */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > 74) {
      out += '\r\n ';
      bytes = 1;
    }
    out += ch;
    bytes += n;
  }
  return out;
}

/** File .ics untuk Apple Kalender, Outlook, dan kalender HP; dengan pengingat 2 jam sebelum main. */
export function buildIcs(e: CalendarEvent, now: Date = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lapangin//Booking Futsal//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.id}@lapangin`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(e.start_at)}`,
    `DTEND:${icsStamp(e.end_at)}`,
    `SUMMARY:${esc(title(e))}`,
    `LOCATION:${esc(place())}`,
    `GEO:${VENUE.lat.toFixed(6)};${VENUE.lng.toFixed(6)}`,
    `DESCRIPTION:${esc(details(e))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(title(e))}`,
    'TRIGGER:-PT2H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarUrl(e: CalendarEvent): string {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: title(e),
    dates: `${icsStamp(e.start_at)}/${icsStamp(e.end_at)}`,
    details: details(e),
    location: place(),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
