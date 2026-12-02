import type { Source } from '../types';
import { hostOf, yearOf, fmtDate } from './util';

/** "Jane Doe; John Smith" / "Doe, Jane & Smith, John" → APA author list "Doe, J., & Smith, J." */
function apaAuthors(raw: string): string {
  const parts = raw
    .split(/\s*(?:;|&|\band\b|\bund\b|\n)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const names = parts.map((p) => {
    let last: string, first: string;
    if (p.includes(',')) {
      [last, first] = p.split(',').map((x) => x.trim());
    } else {
      const w = p.split(/\s+/);
      if (w.length === 1) return w[0];
      last = w.pop()!;
      first = w.join(' ');
    }
    const initials = (first ?? '')
      .split(/[\s-]+/)
      .filter(Boolean)
      .map((n) => n[0].toUpperCase() + '.')
      .join(' ');
    return initials ? `${last}, ${initials}` : last;
  });
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]}, & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, & ${names[names.length - 1]}`;
}

const end = (s: string) => (s && !/[.?!]$/.test(s) ? s + '.' : s);

function dateApa(s: Source, full: boolean): string {
  if (!s.published_at) return '(n.d.)';
  const y = yearOf(s.published_at);
  if (!full || !/\d{4}-\d{2}/.test(s.published_at)) return `(${y || s.published_at})`;
  const d = new Date(s.published_at);
  if (isNaN(d.getTime())) return `(${y})`;
  const md = d.toLocaleDateString('en-US', { month: 'long', day: /\d{4}-\d{2}-\d{2}/.test(s.published_at) ? 'numeric' : undefined });
  return `(${y}, ${md})`;
}

/** Plain-text APA 7 style reference. Italics are not representable in plain text. */
export function apa(s: Source): string {
  const a = s.authors ? end(apaAuthors(s.authors)) : '';
  const d = s.details ?? {};
  const title = end(s.title);
  const link = s.doi ? `https://doi.org/${s.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, '')}` : s.url;
  const lead = (date: string) => (a ? `${a} ${date}. ${title}` : `${title} ${date}.`);
  let out: string;
  switch (s.type) {
    case 'book':
      out = `${lead(dateApa(s, false))}${d.edition ? ` (${d.edition} ed.).` : ''} ${end(s.publication)}`;
      break;
    case 'chapter':
      out = `${lead(dateApa(s, false))} In ${d.editors ? `${d.editors} (Ed.), ` : ''}${d.book_title || ''}${d.page_range ? ` (pp. ${d.page_range})` : ''}. ${end(s.publication)}`;
      break;
    case 'journal_article':
      out = `${lead(dateApa(s, false))} ${s.publication}${d.volume ? `, ${d.volume}` : ''}${d.issue ? `(${d.issue})` : ''}${d.pages ? `, ${d.pages}` : ''}.`;
      break;
    case 'newspaper_article':
    case 'magazine_article':
    case 'essay':
      out = `${lead(dateApa(s, true))} ${s.publication}${d.issue ? `, ${d.issue}` : ''}.`;
      break;
    case 'web_article':
      out = `${lead(dateApa(s, true))} ${end(s.publication || hostOf(s.url))}`;
      break;
    case 'religious_text':
      out = `${s.publication ? end(s.publication) + ' ' : ''}${[d.chapter, d.verse].filter(Boolean).join(', ')}${d.translation ? ` (${d.translation}, Trans.)` : ''}. ${title}`;
      break;
    default:
      out = `${lead(dateApa(s, true))} ${end(s.publication)}`;
  }
  return `${out} ${link ?? ''}`.replace(/\s+/g, ' ').replace(/\s\./g, '.').replace(/\.\./g, '.').trim();
}

export function shortRef(s: Source): string {
  const bits = [s.authors, s.publication, yearOf(s.published_at) || fmtDate(s.published_at)].filter(Boolean);
  return bits.join(' · ');
}
