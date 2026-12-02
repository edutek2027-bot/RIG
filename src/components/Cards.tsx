import { Link } from 'react-router-dom';
import type { Entry, Source } from '../types';
import { ENTRY_ICONS, kindLabel, statusLabel, typeShort } from '../sourceTypes';
import { useStore } from '../data/store';
import { useUI } from './Overlays';
import { Icon } from './Icon';
import { ProgressBar, SourceCover, TagPill, TypeIcon, progressOf } from './ui';
import { cx, relDate, yearOf } from '../lib/util';
import { useT } from '../i18n';

export function EntryCard({ entry, showSources = true, compact = false }: { entry: Entry; showSources?: boolean; compact?: boolean }) {
  const store = useStore();
  const ui = useUI();
  const t = useT();
  const sources = showSources ? store.sourcesForEntry(entry.id) : [];
  const tags = store.tagsFor({ entry_id: entry.id });
  const isQuote = entry.kind === 'quote';
  return (
    <article className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">
      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-ink-400">
        <Icon name={ENTRY_ICONS[entry.kind]} className="w-3.5 h-3.5" />
        <span className="font-medium uppercase tracking-wider">{kindLabel(t, entry.kind)}</span>
        {entry.location && <span>· {entry.location}</span>}
        {entry.is_favorite && <Icon name="star" filled className="w-3 h-3 text-amber-500" />}
        <span className="ml-auto">{relDate(entry.created_at, t)}</span>
      </div>
      <p
        className={cx(
          'whitespace-pre-wrap text-ink-800 dark:text-ink-100',
          isQuote ? 'font-serif text-[17px] italic leading-relaxed' : 'text-[15px] leading-relaxed',
          compact && 'line-clamp-3',
        )}
      >
        {isQuote ? `“${entry.text}”` : entry.text}
      </p>
      {(sources.length > 0 || (!compact && tags.length > 0)) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {sources.map((s) => (
            <Link key={s.id} to={`/library/${s.id}`} className="inline-flex max-w-full items-center gap-1 text-xs text-ink-500 hover:text-sage-700 dark:text-ink-400">
              <Icon name="link" className="w-3 h-3 shrink-0" />
              <span className="truncate">{s.title}</span>
            </Link>
          ))}
          {!compact && tags.map((tg) => <TagPill key={tg.id} name={tg.name} />)}
        </div>
      )}
      {!compact && (
        <div className="-mb-2 -mr-2 mt-1 flex justify-end text-ink-300 dark:text-ink-600">
          <button onClick={() => store.toggleFavorite(entry.id)} className={cx('rounded-lg p-2 hover:text-ink-500', entry.is_favorite && 'text-amber-500')} aria-label={t('nf.favourite')}>
            <Icon name="star" className="w-4 h-4" filled={entry.is_favorite} />
          </button>
          <button onClick={() => ui.editEntry({ id: entry.id })} className="rounded-lg p-2 hover:text-ink-500" aria-label={t('c.edit')}>
            <Icon name="edit" className="w-4 h-4" />
          </button>
          <button onClick={() => ui.confirm(t('c.sure'), () => store.deleteEntry(entry.id))} className="rounded-lg p-2 hover:text-ink-500" aria-label={t('c.delete')}>
            <Icon name="trash" className="w-4 h-4" />
          </button>
        </div>
      )}
    </article>
  );
}

export function SourceRow({ source, right }: { source: Source; right?: React.ReactNode }) {
  const t = useT();
  const p = progressOf(source);
  const sub = [source.authors, source.publication, yearOf(source.published_at)].filter(Boolean).join(' · ');
  return (
    <Link to={`/library/${source.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-ink-200/60 transition hover:ring-ink-300 dark:bg-ink-900 dark:ring-ink-800">
      <TypeIcon type={source.type} className="w-5 h-5" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink-900 dark:text-ink-50">{source.title}</p>
        <p className="truncate text-[13px] text-ink-500 dark:text-ink-400">
          {sub ? `${sub} · ` : ''}
          {typeShort(t, source.type)}
        </p>
        {p != null && source.status === 'reading' && (
          <div className="mt-1.5">
            <ProgressBar value={p} />
          </div>
        )}
      </div>
      {right ?? (source.status !== 'reading' && <span className="shrink-0 text-xs text-ink-400">{statusLabel(t, source.status)}</span>)}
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
