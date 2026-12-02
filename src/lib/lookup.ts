import type { Source, SourceType } from '../types';
import { hostOf } from './util';

export type Suggestion = Partial<Source> & { details?: Record<string, string> };

/** Book lookup via Open Library (CORS-enabled, no key needed). */
export async function lookupIsbn(isbnRaw: string): Promise<Suggestion | null> {
  const isbn = isbnRaw.replace(/[^0-9Xx]/g, '');
  if (isbn.length < 10) return null;
  const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
  if (!res.ok) return null;
  const json = await res.json();
  const b = json[`ISBN:${isbn}`];
  if (!b) return null;
  return {
    type: 'book',
    title: [b.title, b.subtitle].filter(Boolean).join(': '),
    authors: (b.authors ?? []).map((a: { name: string }) => a.name).join('; '),
    publication: (b.publishers ?? []).map((p: { name: string }) => p.name)[0] ?? '',
    published_at: b.publish_date ?? '',
    total_pages: b.number_of_pages ?? null,
    isbn,
    cover_url: b.cover?.medium ?? b.cover?.large ?? '',
  };
}

/** Article lookup by DOI via Crossref (CORS-enabled). */
export async function lookupDoi(doiRaw: string): Promise<Suggestion | null> {
  const doi = doiRaw.replace(/^https?:\/\/(dx\.)?doi\.org\//, '').trim();
  if (!doi.startsWith('10.')) return null;
  const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
  if (!res.ok) return null;
  const m = (await res.json()).message;
  const dp = m.issued?.['date-parts']?.[0] ?? [];
  return {
    type: 'journal_article',
    title: m.title?.[0] ?? '',
    authors: (m.author ?? []).map((a: { given?: string; family?: string }) => [a.given, a.family].filter(Boolean).join(' ')).join('; '),
    publication: m['container-title']?.[0] ?? '',
    published_at: dp.map((x: number) => String(x).padStart(2, '0')).join('-'),
    doi,
    url: m.URL ?? '',
    details: { volume: m.volume ?? '', issue: m.issue ?? '', pages: m.page ?? '' },
  };
}

function parseHtmlMeta(html: string, url: string): Suggestion {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const meta = (...names: string[]) => {
    for (const n of names) {
      const el = doc.querySelector(`meta[property="${n}"], meta[name="${n}"]`);
      const v = el?.getAttribute('content');
      if (v) return v.trim();
    }
    return '';
  };
  const published = meta('article:published_time', 'datePublished', 'date', 'DC.date', 'citation_publication_date');
  return {
    title: meta('og:title', 'twitter:title', 'citation_title') || doc.title || '',
    authors: meta('author', 'article:author', 'citation_author', 'parsely-author'),
    publication: meta('og:site_name', 'citation_journal_title') || hostOf(url),
    published_at: published ? published.slice(0, 10) : '',
    cover_url: meta('og:image', 'twitter:image'),
    doi: meta('citation_doi'),
  };
}

/**
 * Reads Open Graph / meta tags of a URL. Browsers block most cross-site requests (CORS),
 * so after a direct attempt we fall back to the public microlink.io metadata service.
 * Only the citation data is kept – never the article text.
 */
export async function lookupUrl(url: string): Promise<Suggestion> {
  const fallback: Suggestion = { url, publication: hostOf(url) };
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) {
      const html = await res.text();
      return { ...fallback, ...stripEmpty(parseHtmlMeta(html, url)) };
    }
  } catch {
    /* CORS blocked – expected for most sites */
  }
  try {
    const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const j = (await res.json()).data ?? {};
      return {
        ...fallback,
        ...stripEmpty({
          title: j.title ?? '',
          authors: j.author ?? '',
          publication: j.publisher ?? '',
          published_at: j.date ? String(j.date).slice(0, 10) : '',
          cover_url: j.image?.url ?? '',
        }),
      };
    }
  } catch {
    /* offline or service unavailable */
  }
  return fallback;
}

function stripEmpty<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null)) as Partial<T>;
}

export function guessTypeFromUrl(url: string): SourceType {
  const h = hostOf(url);
  if (/doi\.org|pubmed|ncbi|sciencedirect|springer|wiley|jstor|tandfonline|sagepub|nature\.com|frontiersin|plos/.test(h)) return 'journal_article';
  if (/zeit|faz|sueddeutsche|spiegel|nytimes|guardian|washingtonpost|bbc|welt|taz|nzz|hurriyet|sabah|milliyet|cumhuriyet|tagesschau|reuters|apnews/.test(h)) return 'newspaper_article';
  if (/quran|sunnah|bible|biblegateway/.test(h)) return 'religious_text';
  return 'web_article';
}
