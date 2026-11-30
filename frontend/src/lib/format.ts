/**
 * Dates from the API carry the server's timezone offset (settings.TIME_ZONE, Asia/Kolkata), e.g.
 * 2026-11-23T14:30:00+05:30. The original site always showed that server wall-clock time, so we read
 * the date/time parts straight from the string instead of converting to the browser's timezone.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');

function parts(iso?: string | null) {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(iso) : null;
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], h: +(m[4] ?? 0), mi: +(m[5] ?? 0), hasTime: m[4] !== undefined };
}

/** "November 23, 2026 14:30" */
export function formatDateTime(iso?: string | null): string {
  const p = parts(iso);
  if (!p) return iso ?? '—';
  return `${MONTHS[p.mo - 1]} ${pad(p.d)}, ${p.y} ${pad(p.h)}:${pad(p.mi)}`;
}

/** "23 Nov 2026, 02:30 PM" */
export function formatDateTime12(iso?: string | null): string {
  const p = parts(iso);
  if (!p) return iso ?? '—';
  const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${pad(p.d)} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.y}, ${pad(h12)}:${pad(p.mi)} ${p.h >= 12 ? 'PM' : 'AM'}`;
}

/** "23 Nov 2026" */
export function formatDate(iso?: string | null): string {
  const p = parts(iso);
  if (!p) return iso ?? '—';
  return `${pad(p.d)} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.y}`;
}

export function formatTime(iso?: string | null): string {
  const p = parts(iso);
  return p && p.hasTime ? `${pad(p.h)}:${pad(p.mi)}` : '—';
}

export const rupees = (v: string | number) => `₹${Number(v).toFixed(2)}`;

export const capitalize = (s?: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '—');

/** Today as yyyy-mm-dd in the browser's calendar, for <input type="date">. */
export function todayInputValue(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Now as yyyy-mm-ddThh:mm for <input type="datetime-local" min=...>. */
export function nowInputValue(): string {
  const d = new Date();
  return `${todayInputValue()}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');
