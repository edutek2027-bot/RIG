import { useMemo, useState } from 'react';
import type { Source, SourceType } from '../types';
import { SOURCE_TYPES, STATUSES, typeConfig } from '../sourceTypes';
import { useStore } from '../data/store';
import { Button, Field, Input, Select, Stars, TagInput, Textarea } from './ui';
import { Icon } from './Icon';
import { guessTypeFromUrl, lookupDoi, lookupIsbn, lookupUrl, type Suggestion } from '../lib/lookup';
import { cx, today } from '../lib/util';

type Draft = Partial<Source> & { title: string; type: SourceType; details: Record<string, string> };

export function SourceForm({ initial, onDone }: { initial?: Partial<Source>; onDone: (s?: Source) => void }) {
  const store = useStore();
  const { data } = store;
  const existing = initial?.id ? data.sources.find((s) => s.id === initial.id) : undefined;
  const [d, setD] = useState<Draft>(() => ({
    type: 'book',
    status: 'to_read',
    title: '',
    details: {},
    ...(existing ?? initial ?? {}),
  } as Draft));
  const [tags, setTags] = useState<string[]>(() => (existing ? store.tagsFor({ source_id: existing.id }).map((t) => t.name) : []));
  const [more, setMore] = useState(!!existing);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const cfg = typeConfig(d.type);
  const allTags = useMemo(() => data.tags.map((t) => t.name), [data.tags]);

  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const setDetail = (k: string, v: string) => setD((x) => ({ ...x, details: { ...x.details, [k]: v } }));

  const applySuggestion = (s: Suggestion | null, msg: string) => {
    if (!s) {
      setNote('Nothing found – you can fill in the fields yourself.');
      return;
    }
    setD((x) => {
      const merged: Draft = { ...x, details: { ...x.details } };
      (Object.entries(s) as [keyof Suggestion, unknown][]).forEach(([k, v]) => {
        if (v === '' || v == null) return;
        if (k === 'details') Object.assign(merged.details, Object.fromEntries(Object.entries(v as object).filter(([, vv]) => vv)));
        else (merged as Record<string, unknown>)[k] = v;
      });
      return merged;
    });
    setMore(true);
    setNote(msg);
  };

  const fetchLink = async () => {
    const raw = link.trim();
    if (!raw) return;
    setBusy(true);
    setNote('');
    try {
      if (/^(https?:\/\/(dx\.)?doi\.org\/)?10\.\d{3,}/.test(raw)) {
        applySuggestion(await lookupDoi(raw), 'Details suggested from Crossref – please check them.');
      } else if (/^[\d\-\s]{10,17}[Xx]?$/.test(raw)) {
        applySuggestion(await lookupIsbn(raw), 'Details suggested from Open Library – please check them.');
      } else {
        const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
        const s = await lookupUrl(url);
        applySuggestion({ type: d.title ? d.type : guessTypeFromUrl(url), ...s }, 'Details suggested from the page – please check them. Only the reference is saved, never the article text.');
      }
    } catch {
      setNote('Could not load details (offline?). You can fill in the fields yourself.');
    } finally {
      setBusy(false);
    }
  };

  const lookupField = async (kind: 'isbn' | 'doi') => {
    setBusy(true);
    setNote('');
    try {
      if (kind === 'isbn') applySuggestion(await lookupIsbn(d.isbn ?? ''), 'Details suggested from Open Library – please check them.');
      else applySuggestion(await lookupDoi(d.doi ?? ''), 'Details suggested from Crossref – please check them.');
    } catch {
      setNote('Lookup failed (offline?).');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!d.title.trim()) return;
    const patch: Draft = { ...d, title: d.title.trim() };
    if (patch.status === 'completed' && !patch.finished_at) patch.finished_at = today();
    if ((patch.status === 'reading' || patch.status === 'completed') && !patch.started_at) patch.started_at = today();
    if (patch.status === 'completed' && cfg.progress === 'pages' && patch.total_pages) patch.current_page = patch.total_pages;
    const saved = store.saveSource(patch, tags);
    onDone(saved);
  };

  const fieldValue = (f: (typeof cfg.fields)[number]) => (f.column ? ((d as Record<string, unknown>)[f.column] ?? '') : d.details[f.key] ?? '') as string | number;
  const setField = (f: (typeof cfg.fields)[number], v: string) => {
    if (!f.column) return setDetail(f.key, v);
    if (f.column === 'total_pages') return set({ total_pages: v ? Math.max(0, parseInt(v, 10)) || null : null });
    set({ [f.column]: v } as Partial<Draft>);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-5"
    >
      {!existing && (
        <div className="rounded-2xl bg-sage-50 p-3 dark:bg-sage-900/30">
          <p className="mb-2 text-[13px] font-medium text-sage-800 dark:text-sage-200">Quick capture – paste a link, DOI or ISBN</p>
          <div className="flex gap-2">
            <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…  ·  10.1000/xyz  ·  978-…" inputMode="url" autoCapitalize="off" />
            <Button type="button" variant="primary" onClick={fetchLink} disabled={busy || !link.trim()}>
              {busy ? '…' : 'Fetch'}
            </Button>
          </div>
        </div>
      )}
      {note && <p className="rounded-xl bg-amber-400/10 px-3 py-2 text-[13px] text-ink-700 dark:text-ink-200">{note}</p>}

      <Field label="Type">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 no-scrollbar">
          {SOURCE_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => set({ type: t.id })}
              className={cx(
                'flex shrink-0 flex-col items-center gap-1 rounded-xl border px-3 py-2 text-xs transition',
                d.type === t.id ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-400 dark:bg-sage-400 dark:text-ink-950' : 'border-ink-200 text-ink-600 dark:border-ink-700 dark:text-ink-300',
              )}
            >
              <Icon name={t.icon} className="w-5 h-5" />
              {t.short}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Title *">
        <Input value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="What are you reading?" required autoFocus={!existing && !initial?.title} />
      </Field>
      <Field label="Author(s)" hint="Separate several authors with “;”">
        <Input value={d.authors ?? ''} onChange={(e) => set({ authors: e.target.value })} placeholder="e.g. Maryanne Wolf" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Status">
          <Select value={d.status} onChange={(e) => set({ status: e.target.value as Source['status'] })}>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category">
          <Select value={d.category_id ?? ''} onChange={(e) => set({ category_id: e.target.value || null })}>
            <option value="">—</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {cfg.progress === 'pages' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Current page">
            <Input type="number" inputMode="numeric" min={0} value={d.current_page ?? ''} onChange={(e) => set({ current_page: e.target.value === '' ? null : Math.max(0, parseInt(e.target.value, 10)) })} />
          </Field>
          <Field label="Total pages">
            <Input type="number" inputMode="numeric" min={0} value={d.total_pages ?? ''} onChange={(e) => set({ total_pages: e.target.value === '' ? null : Math.max(0, parseInt(e.target.value, 10)) })} />
          </Field>
        </div>
      )}
      {cfg.progress === 'percent' && d.status !== 'completed' && (
        <Field label={`Progress: ${d.progress_percent ?? 0}%`}>
          <input type="range" min={0} max={100} step={5} value={d.progress_percent ?? 0} onChange={(e) => set({ progress_percent: parseInt(e.target.value, 10) })} className="w-full accent-sage-600" />
        </Field>
      )}

      <Field label="Tags">
        <TagInput value={tags} onChange={setTags} suggestions={allTags} />
      </Field>

      <button type="button" onClick={() => setMore((m) => !m)} className="flex items-center gap-1 text-sm font-medium text-sage-700 dark:text-sage-300">
        <Icon name="chevron" className={cx('w-4 h-4 transition', more && 'rotate-90')} />
        {more ? 'Fewer details' : 'More details (optional)'}
      </button>

      {more && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {cfg.fields
              .filter((f) => f.column !== 'total_pages' || cfg.progress !== 'pages')
              .map((f) => (
                <Field key={f.key} label={f.label} className={f.key === 'publication' || f.key === 'book_title' ? 'col-span-2' : ''}>
                  <div className="flex gap-2">
                    <Input
                      type={f.input === 'number' ? 'number' : f.input === 'date' ? 'date' : 'text'}
                      value={fieldValue(f)}
                      onChange={(e) => setField(f, e.target.value)}
                      placeholder={f.placeholder}
                    />
                    {(f.column === 'isbn' || f.column === 'doi') && (
                      <Button type="button" variant="secondary" size="sm" onClick={() => lookupField(f.column as 'isbn' | 'doi')} disabled={busy || !fieldValue(f)} aria-label="Look up">
                        <Icon name="search" className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </Field>
              ))}
            <Field label={cfg.publishedLabel}>
              <Input value={d.published_at ?? ''} onChange={(e) => set({ published_at: e.target.value })} placeholder={cfg.publishedLabel === 'Year' ? '2024' : '2024-05-17'} />
            </Field>
          </div>
          <Field label="Link (URL)">
            <Input type="url" inputMode="url" value={d.url ?? ''} onChange={(e) => set({ url: e.target.value })} placeholder="https://" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Started">
              <Input type="date" value={d.started_at ?? ''} onChange={(e) => set({ started_at: e.target.value })} />
            </Field>
            <Field label="Finished">
              <Input type="date" value={d.finished_at ?? ''} onChange={(e) => set({ finished_at: e.target.value })} />
            </Field>
          </div>
          <Field label="Cover image URL">
            <Input type="url" inputMode="url" value={d.cover_url ?? ''} onChange={(e) => set({ cover_url: e.target.value })} placeholder="https://…jpg" />
          </Field>
          <Field label="Personal rating">
            <Stars value={d.rating ?? null} onChange={(v) => set({ rating: v })} size="w-6 h-6" />
          </Field>
          {d.type === 'other' && (
            <Field label="Notes on the source">
              <Textarea rows={2} value={d.details.note ?? ''} onChange={(e) => setDetail('note', e.target.value)} />
            </Field>
          )}
        </div>
      )}

      <div className="sticky bottom-0 -mx-5 flex gap-2 bg-ink-50 px-5 pt-2 dark:bg-ink-900">
        <Button type="button" variant="secondary" onClick={() => onDone()} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" disabled={!d.title.trim()} className="flex-[2]">
          {existing ? 'Save' : 'Add source'}
        </Button>
      </div>
    </form>
  );
}
