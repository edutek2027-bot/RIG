import { useMemo, useState } from 'react';
import type { Entry, EntryKind } from '../types';
import { ENTRY_KINDS } from '../sourceTypes';
import { useStore } from '../data/store';
import { AutoTextarea, Button, Chip, Field, Input, TagInput, TypeIcon } from './ui';
import { Icon } from './Icon';
import { cx } from '../lib/util';

export function EntryForm({
  initial,
  presetSourceIds,
  onDone,
}: {
  initial?: Partial<Entry>;
  presetSourceIds?: string[];
  onDone: (e?: Entry) => void;
}) {
  const store = useStore();
  const { data } = store;
  const existing = initial?.id ? data.entries.find((e) => e.id === initial.id) : undefined;
  const [kind, setKind] = useState<EntryKind>(existing?.kind ?? initial?.kind ?? 'thought');
  const [text, setText] = useState(existing?.text ?? initial?.text ?? '');
  const [location, setLocation] = useState(existing?.location ?? '');
  const [fav, setFav] = useState(existing?.is_favorite ?? false);
  const [sourceIds, setSourceIds] = useState<string[]>(() => (existing ? store.sourcesForEntry(existing.id).map((s) => s.id) : presetSourceIds ?? []));
  const [tags, setTags] = useState<string[]>(() => (existing ? store.tagsFor({ entry_id: existing.id }).map((t) => t.name) : []));
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState('');
  const [showMore, setShowMore] = useState(!!existing && (!!existing.location || tags.length > 0));

  const allTags = useMemo(() => data.tags.map((t) => t.name), [data.tags]);
  const candidates = useMemo(() => {
    const needle = q.toLowerCase();
    const list = [...data.sources].sort((a, b) => (a.status === 'reading' ? -1 : 0) - (b.status === 'reading' ? -1 : 0));
    return list.filter((s) => !needle || `${s.title} ${s.authors} ${s.publication}`.toLowerCase().includes(needle)).slice(0, 30);
  }, [data.sources, q]);

  const save = () => {
    if (!text.trim()) return;
    const saved = store.saveEntry({ id: existing?.id, kind, text: text.trim(), location: location.trim(), is_favorite: fav }, sourceIds, tags);
    onDone(saved);
  };

  const selected = data.sources.filter((s) => sourceIds.includes(s.id));
  const toggle = (id: string) => setSourceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-4"
    >
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar">
        {ENTRY_KINDS.map((k) => (
          <Chip key={k.id} active={kind === k.id} onClick={() => setKind(k.id)} icon={k.icon}>
            {k.label}
          </Chip>
        ))}
      </div>

      <AutoTextarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save();
        }}
        rows={4}
        autoFocus
        placeholder={kind === 'quote' ? 'Paste or type a short quote…' : kind === 'question' ? 'What are you wondering about?' : 'What is on your mind?'}
        className={cx('min-h-[120px] text-[17px]', kind === 'quote' && 'font-serif italic')}
      />

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[13px] font-medium text-ink-600 dark:text-ink-300">Source(s) – optional</span>
          <button type="button" onClick={() => setPicking((p) => !p)} className="text-[13px] font-medium text-sage-700 dark:text-sage-300">
            {picking ? 'Done' : selected.length ? 'Change' : '+ Link a source'}
          </button>
        </div>
        {selected.length > 0 && !picking && (
          <div className="flex flex-wrap gap-1.5">
            {selected.map((s) => (
              <span key={s.id} className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-white py-1 pl-1 pr-2 text-sm shadow-sm ring-1 ring-ink-200 dark:bg-ink-800 dark:ring-ink-700">
                <TypeIcon type={s.type} className="w-3.5 h-3.5" />
                <span className="truncate">{s.title}</span>
                <button type="button" onClick={() => toggle(s.id)} aria-label="Unlink">
                  <Icon name="close" className="w-3.5 h-3.5 text-ink-400" />
                </button>
              </span>
            ))}
          </div>
        )}
        {!selected.length && !picking && <p className="text-sm text-ink-400">Free thought – not linked to any source.</p>}
        {picking && (
          <div className="rounded-xl border border-ink-200 dark:border-ink-700">
            <div className="border-b border-ink-200 p-2 dark:border-ink-700">
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your library…" className="py-2" />
            </div>
            <div className="max-h-56 overflow-y-auto p-1">
              {candidates.length === 0 && <p className="p-3 text-sm text-ink-400">No sources yet.</p>}
              {candidates.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => toggle(s.id)}
                  className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-ink-100 dark:hover:bg-ink-800"
                >
                  <TypeIcon type={s.type} className="w-3.5 h-3.5" />
                  <span className="min-w-0 flex-1 truncate text-sm">{s.title}</span>
                  {sourceIds.includes(s.id) && <Icon name="check" className="w-4 h-4 text-sage-600" />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {!showMore ? (
        <button type="button" onClick={() => setShowMore(true)} className="text-sm font-medium text-sage-700 dark:text-sage-300">
          + Location, tags, favourite
        </button>
      ) : (
        <div className="space-y-4">
          <Field label="Location (Stelle)" hint="e.g. p. 42 · para. 3 · Surah 2, Verse 286 · ch. 4">
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </Field>
          <Field label="Tags">
            <TagInput value={tags} onChange={setTags} suggestions={allTags} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-ink-700 dark:text-ink-200">
            <input type="checkbox" checked={fav} onChange={(e) => setFav(e.target.checked)} className="h-4 w-4 accent-sage-600" />
            Mark as favourite
          </label>
        </div>
      )}

      <div className="sticky bottom-0 -mx-5 flex gap-2 bg-ink-50 px-5 pt-2 dark:bg-ink-900">
        <Button type="button" variant="secondary" onClick={() => onDone()} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" disabled={!text.trim()} className="flex-[2]">
          Save
        </Button>
      </div>
    </form>
  );
}
