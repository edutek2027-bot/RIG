import { Link } from 'react-router-dom';
import type { Entry, Source } from '../types';
import { entryKind, statusLabel, typeConfig } from '../sourceTypes';
import { useStore } from '../data/store';
import { useUI } from './Overlays';
import { Icon } from './Icon';
import { ProgressBar, SourceCover, TagPill, TypeIcon, progressOf } from './ui';
import { cx, relDate, yearOf } from '../lib/util';

export function EntryCard({ entry, showSources = true, compact = false }: { entry: Entry; showSources?: boolean; compact?: boolean }) {
  const store = useStore();
  const ui = useUI();
  const k = entryKind(entry.kind);
  const sources = showSources ? store.sourcesForEntry(entry.id) : [];
  const tags = store.tagsFor({ entry_id: entry.id });
  const isQuote = entry.kind === 'quote';
  return (
    <article className="group rounded-2xl border border-ink-200/70 bg-white p-4 dark:border-ink-800 dark:bg-ink-900">
      <div className="mb-2 flex items-center gap-2 text-xs text-ink-500 dark:text-ink-400">
        <Icon name={k.icon} className="w-3.5 h-3.5" />
        <span className="font-medium uppercase tracking-wide">{k.label}</span>
        {entry.location && <span>· {entry.location}</span>}
        <span className="ml-auto">{relDate(entry.created_at)}</span>
      </div>
      <p
        className={cx(
          'whitespace-pre-wrap text-ink-800 dark:text-ink-100',
          isQuote ? 'border-l-2 border-amber-400 pl-3 font-serif text-[17px] italic leading-relaxed' : 'text-[15px] leading-relaxed',
          compact && 'line-clamp-4',
        )}
      >
        {entry.text}
      </p>
      {(sources.length > 0 || tags.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {sources.map((s) => (
            <Link key={s.id} to={`/library/${s.id}`} className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-ink-50 py-0.5 pl-0.5 pr-2 text-xs text-ink-600 hover:bg-ink-100 dark:bg-ink-800 dark:text-ink-300">
              <TypeIcon type={s.type} className="w-3 h-3" />
              <span className="truncate">{s.title}</span>
            </Link>
          ))}
          {tags.map((t) => (
            <TagPill key={t.id} name={t.name} />
          ))}
        </div>
      )}
      {!compact && (
        <div className="-mb-2 -mr-2 mt-2 flex justify-end gap-0.5 text-ink-400">
          <button onClick={() => store.toggleFavorite(entry.id)} className={cx('rounded-lg p-2 hover:bg-ink-100 dark:hover:bg-ink-800', entry.is_favorite && 'text-amber-500')} aria-label="Favourite">
            <Icon name="star" className="w-4 h-4" filled={entry.is_favorite} />
          </button>
          <button onClick={() => ui.addToCollection({ entry_id: entry.id })} className="rounded-lg p-2 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Add to collection">
            <Icon name="collections" className="w-4 h-4" />
          </button>
          <button onClick={() => ui.editEntry({ id: entry.id })} className="rounded-lg p-2 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Edit">
            <Icon name="edit" className="w-4 h-4" />
          </button>
          <button
            onClick={() => ui.confirm('This entry will be deleted permanently.', () => store.deleteEntry(entry.id))}
            className="rounded-lg p-2 hover:bg-ink-100 dark:hover:bg-ink-800"
            aria-label="Delete"
          >
            <Icon name="trash" className="w-4 h-4" />
          </button>
        </div>
      )}
    </article>
  );
}

export function SourceRow({ source, right }: { source: Source; right?: React.ReactNode }) {
  const store = useStore();
  const cfg = typeConfig(source.type);
  const p = progressOf(source);
  const cat = store.data.categories.find((c) => c.id === source.category_id)?.name;
  return (
    <Link to={`/library/${source.id}`} className="flex items-center gap-3 rounded-2xl border border-ink-200/70 bg-white p-3 transition hover:border-ink-300 dark:border-ink-800 dark:bg-ink-900 dark:hover:border-ink-700">
      <div className="w-11 shrink-0">
        <SourceCover source={source} className="!rounded-lg !p-1.5 [&_p]:hidden" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink-900 dark:text-ink-50">{source.title}</p>
        <p className="truncate text-[13px] text-ink-500 dark:text-ink-400">
          {[source.authors, source.publication, yearOf(source.published_at)].filter(Boolean).join(' · ') || cfg.label}
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs text-ink-400">
          <span>{cfg.short}</span>
          <span>· {statusLabel(source.status)}</span>
          {cat && <span className="truncate">· {cat}</span>}
        </div>
        {p != null && source.status === 'reading' && (
          <div className="mt-1.5">
            <ProgressBar value={p} />
          </div>
        )}
      </div>
      {right}
    </Link>
  );
}

export function SourceTile({ source }: { source: Source }) {
  const p = progressOf(source);
  return (
    <Link to={`/library/${source.id}`} className="group block">
      <SourceCover source={source} className="transition group-hover:-translate-y-0.5 group-hover:shadow-md" />
      <p className="mt-2 line-clamp-2 text-[13px] font-medium leading-snug text-ink-800 dark:text-ink-100">{source.title}</p>
      {source.authors && <p className="truncate text-xs text-ink-500 dark:text-ink-400">{source.authors}</p>}
      {p != null && source.status === 'reading' && (
        <div className="mt-1.5">
          <ProgressBar value={p} />
        </div>
      )}
    </Link>
  );
}
