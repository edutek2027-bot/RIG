export function uid(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const now = () => new Date().toISOString();
export const today = () => new Date().toISOString().slice(0, 10);

let currentLocale: string | undefined;
export const setLocale = (l: string) => {
  currentLocale = l;
};

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(currentLocale, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function monthName(key: string, style: 'long' | 'short' = 'long'): string {
  return new Date(key + '-01T12:00:00').toLocaleDateString(currentLocale, style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' });
}

export function relDate(iso: string, t: (k: string, v?: Record<string, string | number>) => string): string {
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const day = 86400000;
  if (diff < 60000) return t('time.now');
  if (diff < 3600000) return t('time.min', { n: Math.floor(diff / 60000) });
  if (diff < day) return t('time.h', { n: Math.floor(diff / 3600000) });
  if (diff < 2 * day) return t('time.yesterday');
  if (diff < 7 * day) return t('time.days', { n: Math.floor(diff / day) });
  return fmtDate(iso);
}

export function yearOf(s: string): string {
  const m = s?.match(/\d{4}/);
  return m ? m[0] : '';
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function download(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 0);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
