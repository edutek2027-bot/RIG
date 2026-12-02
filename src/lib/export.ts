import type { RigData, Source } from '../types';
import { entryKind, statusLabel, typeConfig } from '../sourceTypes';
import { apa } from './citation';
import { fmtDate } from './util';

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\n');

function tagNames(d: RigData, t: { source_id?: string; entry_id?: string }) {
  const ids = d.taggings.filter((x) => (t.source_id ? x.source_id === t.source_id : x.entry_id === t.entry_id)).map((x) => x.tag_id);
  return d.tags.filter((x) => ids.includes(x.id)).map((x) => x.name);
}
const catName = (d: RigData, id: string | null) => d.categories.find((c) => c.id === id)?.name ?? '';

export function sourcesCsv(d: RigData): string {
  const head = ['title', 'authors', 'type', 'status', 'category', 'tags', 'publication', 'published', 'url', 'doi', 'isbn', 'pages', 'current_page', 'rating', 'started', 'finished', 'citation_apa', 'created'];
  return csv([
    head,
    ...d.sources.map((s) => [
      s.title, s.authors, typeConfig(s.type).label, statusLabel(s.status), catName(d, s.category_id), tagNames(d, { source_id: s.id }).join(' '),
      s.publication, s.published_at, s.url, s.doi, s.isbn, s.total_pages, s.current_page, s.rating, s.started_at, s.finished_at, apa(s), s.created_at,
    ]),
  ]);
}

export function entriesCsv(d: RigData): string {
  const head = ['kind', 'text', 'location', 'favorite', 'sources', 'tags', 'created', 'updated'];
  return csv([
    head,
    ...d.entries.map((e) => {
      const srcIds = d.entry_sources.filter((x) => x.entry_id === e.id).map((x) => x.source_id);
      const titles = d.sources.filter((s) => srcIds.includes(s.id)).map((s) => s.title);
      return [entryKind(e.kind).label, e.text, e.location, e.is_favorite ? 'yes' : '', titles.join(' | '), tagNames(d, { entry_id: e.id }).join(' '), e.created_at, e.updated_at];
    }),
  ]);
}

function sourceMarkdown(d: RigData, s: Source): string {
  const lines: string[] = [];
  lines.push(`## ${s.title}`);
  lines.push('');
  lines.push(`*${typeConfig(s.type).label} · ${statusLabel(s.status)}${catName(d, s.category_id) ? ' · ' + catName(d, s.category_id) : ''}*`);
  lines.push('');
  lines.push(`> ${apa(s)}`);
  const tags = tagNames(d, { source_id: s.id });
  if (tags.length) lines.push('', tags.map((t) => `#${t}`).join(' '));
  const sums = d.summaries.filter((x) => x.source_id === s.id);
  sums.forEach((sum) => {
    lines.push('', `### Summary${sum.title ? ` – ${sum.title}` : ''}`);
    sum.sections.filter((x) => x.text.trim()).forEach((sec) => lines.push('', `**${sec.label}**`, '', sec.text));
  });
  const ids = new Set(d.entry_sources.filter((x) => x.source_id === s.id).map((x) => x.entry_id));
  const entries = d.entries.filter((e) => ids.has(e.id));
  if (entries.length) {
    lines.push('', '### Thoughts & quotes');
    entries.forEach((e) => {
      const loc = e.location ? ` (${e.location})` : '';
      const body = e.kind === 'quote' ? `“${e.text}”` : e.text;
      lines.push('', `- **${entryKind(e.kind).label}**${loc}: ${body.replace(/\n/g, '\n  ')}`);
    });
  }
  return lines.join('\n');
}

export function journalMarkdown(d: RigData): string {
  const out: string[] = ['# RIG – Read · Inspire · Grow', '', `*Personal knowledge journal · exported ${fmtDate(new Date().toISOString())}*`, ''];
  d.sources.forEach((s) => out.push(sourceMarkdown(d, s), '', '---', ''));
  const linked = new Set(d.entry_sources.map((x) => x.entry_id));
  const free = d.entries.filter((e) => !linked.has(e.id));
  if (free.length) {
    out.push('## Free thoughts', '');
    free.forEach((e) => out.push(`- **${entryKind(e.kind).label}** (${fmtDate(e.created_at)}): ${e.text.replace(/\n/g, '\n  ')}`));
    out.push('');
  }
  if (d.collections.length) {
    out.push('## Collections', '');
    d.collections.forEach((c) => {
      out.push(`### ${c.title}`, '');
      if (c.description) out.push(c.description, '');
      const items = d.collection_items.filter((x) => x.collection_id === c.id);
      items.forEach((it) => {
        const s = d.sources.find((x) => x.id === it.source_id);
        const e = d.entries.find((x) => x.id === it.entry_id);
        if (s) out.push(`- ${s.title}`);
        if (e) out.push(`- ${entryKind(e.kind).label}: ${e.text.slice(0, 140)}`);
      });
      if (c.synthesis_note) out.push('', '**What I think about this topic**', '', c.synthesis_note);
      out.push('');
    });
  }
  return out.join('\n');
}

export function backupJson(d: RigData): string {
  return JSON.stringify({ app: 'RIG', version: 1, exported_at: new Date().toISOString(), data: d }, null, 2);
}

/** Minimal Markdown → HTML for the printable (PDF) view. Escapes everything first. */
export function markdownToHtml(md: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
  const html: string[] = [];
  let inList = false;
  for (const line of md.split('\n')) {
    const closeList = () => {
      if (inList) html.push('</ul>');
      inList = false;
    };
    if (/^### /.test(line)) { closeList(); html.push(`<h3>${inline(line.slice(4))}</h3>`); }
    else if (/^## /.test(line)) { closeList(); html.push(`<h2>${inline(line.slice(3))}</h2>`); }
    else if (/^# /.test(line)) { closeList(); html.push(`<h1>${inline(line.slice(2))}</h1>`); }
    else if (/^> /.test(line)) { closeList(); html.push(`<blockquote>${inline(line.slice(2))}</blockquote>`); }
    else if (/^---$/.test(line)) { closeList(); html.push('<hr/>'); }
    else if (/^- /.test(line)) { if (!inList) html.push('<ul>'); inList = true; html.push(`<li>${inline(line.slice(2))}</li>`); }
    else if (/^  /.test(line) && inList) { html.push(`<br/>${inline(line.trim())}`); }
    else if (line.trim() === '') { closeList(); }
    else { closeList(); html.push(`<p>${inline(line)}</p>`); }
  }
  if (inList) html.push('</ul>');
  return html.join('\n');
}
