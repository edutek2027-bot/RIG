import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { EntryCard } from '../components/Cards';
import { Button, Empty, IconButton, ProgressBar, SectionTitle, Select, SourceCover, Stars, TagPill, progressOf } from '../components/ui';
import { Icon } from '../components/Icon';
import { STATUSES, catLabel, newSections, sectionLabel, statusLabel, typeConfig, typeLabel } from '../sourceTypes';
import { apa } from '../lib/citation';
import { copyText, cx, fmtDate, relDate, today } from '../lib/util';
import type { ReadingStatus } from '../types';
import { useT } from '../i18n';

export function SourceDetail() {
  const { id } = useParams();
  const store = useStore();
  const ui = useUI();
  const t = useT();
  const navigate = useNavigate();
  const [showDetails, setShowDetails] = useState(false);
  const s = store.data.sources.find((x) => x.id === id);

  if (!s) return <Empty icon="library" title={t('src.notFound')} action={<Button onClick={() => navigate('/library')}>{t('c.back')}</Button>} />;

  const cfg = typeConfig(s.type);
  const entries = store.entriesForSource(s.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const summaries = store.data.summaries.filter((x) => x.source_id === s.id);
  const tags = store.tagsFor({ source_id: s.id });
  const cat = store.data.categories.find((c) => c.id === s.category_id)?.name;
  const collections = store.data.collections.filter((c) => store.data.collection_items.some((it) => it.collection_id === c.id && it.source_id === s.id));
  const p = progressOf(s);
  const citation = apa(s);

  const setStatus = (status: ReadingStatus) => {
    const patch: Partial<typeof s> = { status };
    if (status === 'completed') {
      if (!s.finished_at) patch.finished_at = today();
      if (cfg.progress === 'pages' && s.total_pages) patch.current_page = s.total_pages;
    }
    if ((status === 'reading' || status === 'completed') && !s.started_at) patch.started_at = today();
    store.saveSource({ ...s, ...patch });
  };

  const rows: [string, string][] = [
    ...cfg.fields.map((f) => [t(f.label), String(f.column ? (s as unknown as Record<string, unknown>)[f.column] ?? '' : s.details?.[f.key] ?? '')] as [string, string]),
    [t(cfg.publishedLabel), s.published_at],
    [t('sf.started'), fmtDate(s.started_at)],
    [t('sf.finished'), fmtDate(s.finished_at)],
  ];
  const detailRows = rows.filter(([, v]) => v && v !== 'null');

  const newSummary = () => {
    const sum = store.saveSummary({ source_id: s.id, template: cfg.summaryTemplate, sections: newSections(cfg.summaryTemplate) });
    navigate(`/summaries/${sum.id}`);
  };

  return (
    <div>
      <button onClick={() => navigate(-1)} className="-ml-2 mb-4 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-900">
        <Icon name="back" className="w-4 h-4" /> {t('c.back')}
      </button>

      <div className="flex gap-4 sm:gap-6">
        <div className="w-24 shrink-0 sm:w-32">
          <SourceCover source={s} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs text-ink-500">
            <Icon name={cfg.icon} className="w-3.5 h-3.5" /> {typeLabel(t, s.type)}
            {cat && <span>· {catLabel(t, cat)}</span>}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold leading-tight sm:text-3xl">{s.title}</h1>
          {s.authors && <p className="mt-1 text-ink-600 dark:text-ink-300">{s.authors}</p>}
          {s.publication && <p className="text-sm text-ink-500">{s.publication}</p>}
          {(tags.length > 0 || s.rating != null) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {s.rating != null && <Stars value={s.rating} size="w-3.5 h-3.5" />}
              {tags.map((x) => (
                <Link key={x.id} to={`/library?tag=${x.id}`}>
                  <TagPill name={x.name} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <Select value={s.status} onChange={(e) => setStatus(e.target.value as ReadingStatus)} className="!w-auto py-2 text-sm" aria-label={t('sf.status')}>
          {STATUSES.map((x) => (
            <option key={x} value={x}>
              {statusLabel(t, x)}
            </option>
          ))}
        </Select>
        <div className="ml-auto flex">
          {s.url && (
            <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label={t('src.openLink')}>
              <Icon name="link" />
            </a>
          )}
          <IconButton icon="collections" label={t('col.addTo')} onClick={() => ui.addToCollection({ source_id: s.id })} />
          <IconButton icon="edit" label={t('c.edit')} onClick={() => ui.editSource({ id: s.id })} />
          <IconButton
            icon="trash"
            label={t('c.delete')}
            onClick={() =>
              ui.confirm(t('src.deleteConfirm'), () => {
                store.deleteSource(s.id);
                navigate('/library');
              })
            }
          />
        </div>
      </div>

      {cfg.progress === 'pages' && s.total_pages && s.status !== 'completed' ? (
        <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-ink-600 dark:text-ink-300">{t('src.pageOf', { p: s.current_page ?? 0, t: s.total_pages })}</span>
            <span className="text-ink-400">{p ?? 0}%</span>
          </div>
          <ProgressBar value={p ?? 0} />
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const v = parseInt(new FormData(e.currentTarget).get('page') as string, 10);
              if (isNaN(v)) return;
              const page = Math.max(0, Math.min(s.total_pages ?? v, v));
              store.saveSource({ ...s, current_page: page, status: s.status === 'to_read' ? 'reading' : s.status, started_at: s.started_at || today() });
              ui.toast(t('src.progressSaved'));
              e.currentTarget.reset();
            }}
          >
            <input
              name="page"
              type="number"
              inputMode="numeric"
              placeholder={t('src.pagePh')}
              className="w-full rounded-xl border border-ink-200 bg-ink-50 px-3 py-2 text-[16px] outline-none focus:border-sage-500 dark:border-ink-700 dark:bg-ink-950"
            />
            <Button size="sm" type="submit">
              {t('src.update')}
            </Button>
          </form>
        </div>
      ) : s.status !== 'completed' ? (
        <Button variant="secondary" size="sm" icon="check" className="mt-3" onClick={() => setStatus('completed')}>
          {t('src.markRead')}
        </Button>
      ) : null}

      {/* Summary */}
      <SectionTitle>{t('src.summary')}</SectionTitle>
      {summaries.length === 0 ? (
        <button
          onClick={newSummary}
          className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-ink-300 p-4 text-left text-ink-600 transition hover:border-sage-400 dark:border-ink-700 dark:text-ink-300"
        >
          <Icon name="summaries" className="w-5 h-5 text-sage-600" />
          <span className="font-medium">{t('src.writeSummary')}</span>
        </button>
      ) : (
        <div className="space-y-2">
          {summaries.map((sum) => {
            const first = sum.sections.find((x) => x.text.trim());
            return (
              <Link key={sum.id} to={`/summaries/${sum.id}`} className="block rounded-2xl bg-white p-4 ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{sum.title || t('src.summary')}</p>
                  <span className="text-xs text-ink-400">{relDate(sum.updated_at, t)}</span>
                </div>
                {first && (
                  <p className="mt-1 line-clamp-2 text-sm text-ink-500 dark:text-ink-400">
                    <span className="font-medium text-ink-600 dark:text-ink-300">{sectionLabel(t, sum.template, first)}: </span>
                    {first.text}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {/* Notes & quotes */}
      <SectionTitle
        action={
          <Button size="sm" variant="ghost" icon="plus" onClick={() => ui.editEntry({ kind: 'thought' }, [s.id])}>
            {t('c.add')}
          </Button>
        }
      >
        {t('src.notes')}
      </SectionTitle>
      {entries.length === 0 ? (
        <p className="text-sm text-ink-400">—</p>
      ) : (
        <div className="space-y-3">
          {entries.map((e) => (
            <EntryCard key={e.id} entry={e} showSources={store.sourcesForEntry(e.id).length > 1} />
          ))}
        </div>
      )}

      {/* Details (collapsed) */}
      <button onClick={() => setShowDetails((x) => !x)} className="mt-8 flex w-full items-center justify-between border-t border-ink-200/70 pt-4 text-sm font-medium text-ink-500 dark:border-ink-800">
        {t('src.details')}
        <Icon name="chevron" className={cx('w-4 h-4 transition', showDetails && 'rotate-90')} />
      </button>
      {showDetails && (
        <div className="mt-3 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-ink-400">{t('src.reference')}</span>
              <button
                onClick={async () => {
                  if (await copyText(citation)) ui.toast(t('src.copied'));
                }}
                className="flex items-center gap-1 text-xs text-sage-700 dark:text-sage-300"
              >
                <Icon name="copy" className="w-3.5 h-3.5" /> {t('c.copy')}
              </button>
            </div>
            <p className="select-all rounded-xl bg-white p-3 font-serif text-[15px] leading-relaxed ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">{citation}</p>
          </div>
          {detailRows.length > 0 && (
            <dl className="divide-y divide-ink-200/70 rounded-xl bg-white px-3 ring-1 ring-ink-200/60 dark:divide-ink-800 dark:bg-ink-900 dark:ring-ink-800">
              {detailRows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2 text-sm">
                  <dt className="text-ink-500">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {collections.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-ink-400">{t('src.inCollections')}:</span>
              {collections.map((c) => (
                <Link key={c.id} to={`/collections/${c.id}`} className="rounded-lg bg-white px-2.5 py-1 ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">
                  {c.title}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
