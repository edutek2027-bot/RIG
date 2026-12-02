import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { EntryCard } from '../components/Cards';
import { Button, Empty, IconButton, ProgressBar, SectionTitle, Select, SourceCover, Stars, TagPill, progressOf } from '../components/ui';
import { Icon } from '../components/Icon';
import { STATUSES, SUMMARY_TEMPLATES, typeConfig } from '../sourceTypes';
import { apa } from '../lib/citation';
import { copyText, fmtDate, relDate, today } from '../lib/util';
import type { ReadingStatus } from '../types';

export function SourceDetail() {
  const { id } = useParams();
  const store = useStore();
  const ui = useUI();
  const navigate = useNavigate();
  const s = store.data.sources.find((x) => x.id === id);

  if (!s) {
    return <Empty icon="library" title="Source not found" action={<Button onClick={() => navigate('/library')}>Back to library</Button>} />;
  }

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
    ...cfg.fields.map((f) => [f.label, String(f.column ? (s as unknown as Record<string, unknown>)[f.column] ?? '' : s.details?.[f.key] ?? '')] as [string, string]),
    [cfg.publishedLabel, s.published_at],
    ['Started', fmtDate(s.started_at)],
    ['Finished', fmtDate(s.finished_at)],
  ];
  const detailRows = rows.filter(([, v]) => v && v !== 'null');

  const newSummary = (template: string) => {
    const t = SUMMARY_TEMPLATES[template];
    const sum = store.saveSummary({ source_id: s.id, template, sections: t.sections.map((x) => ({ ...x, text: '' })) });
    navigate(`/summaries/${sum.id}`);
  };

  return (
    <div>
      <button onClick={() => navigate(-1)} className="-ml-2 mb-4 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-900">
        <Icon name="back" className="w-4 h-4" /> Back
      </button>

      <div className="flex gap-4 sm:gap-6">
        <div className="w-28 shrink-0 sm:w-36">
          <SourceCover source={s} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-ink-500">
            <Icon name={cfg.icon} className="w-3.5 h-3.5" /> {cfg.label}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold leading-tight sm:text-3xl">{s.title}</h1>
          {s.authors && <p className="mt-1 text-ink-600 dark:text-ink-300">{s.authors}</p>}
          {s.publication && <p className="text-sm text-ink-500">{s.publication}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {cat && <span className="rounded-md bg-sage-50 px-1.5 py-0.5 text-xs text-sage-700 dark:bg-sage-900/50 dark:text-sage-200">{cat}</span>}
            {tags.map((t) => (
              <Link key={t.id} to={`/library?tag=${t.id}`}>
                <TagPill name={t.name} />
              </Link>
            ))}
          </div>
          {s.rating != null && (
            <div className="mt-2">
              <Stars value={s.rating} size="w-4 h-4" />
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Select value={s.status} onChange={(e) => setStatus(e.target.value as ReadingStatus)} className="!w-auto py-2 text-sm" aria-label="Reading status">
          {STATUSES.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </Select>
        <div className="ml-auto flex">
          {s.url && (
            <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Open link">
              <Icon name="link" />
            </a>
          )}
          <IconButton icon="collections" label="Add to collection" onClick={() => ui.addToCollection({ source_id: s.id })} />
          <IconButton icon="edit" label="Edit" onClick={() => ui.editSource({ id: s.id })} />
          <IconButton
            icon="trash"
            label="Delete"
            onClick={() =>
              ui.confirm('This source and its summaries will be deleted. Your thoughts and quotes are kept as free entries.', () => {
                store.deleteSource(s.id);
                navigate('/library');
              })
            }
          />
        </div>
      </div>

      {cfg.progress === 'pages' && s.total_pages ? (
        <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-ink-200/70 dark:bg-ink-900 dark:ring-ink-800">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-ink-600 dark:text-ink-300">
              Page <b>{s.current_page ?? 0}</b> of {s.total_pages}
            </span>
            <span className="text-ink-400">{p ?? 0}%</span>
          </div>
          <ProgressBar value={p ?? 0} />
          {s.status !== 'completed' && (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const v = parseInt(new FormData(e.currentTarget).get('page') as string, 10);
                if (isNaN(v)) return;
                const page = Math.max(0, Math.min(s.total_pages ?? v, v));
                store.saveSource({ ...s, current_page: page, status: s.status === 'to_read' ? 'reading' : s.status, started_at: s.started_at || today() });
                ui.toast('Progress saved');
                e.currentTarget.reset();
              }}
            >
              <input
                name="page"
                type="number"
                inputMode="numeric"
                placeholder="I'm on page…"
                className="w-full rounded-xl border border-ink-200 bg-ink-50 px-3 py-2 text-[16px] outline-none focus:border-sage-500 dark:border-ink-700 dark:bg-ink-950"
              />
              <Button size="sm" type="submit">
                Update
              </Button>
            </form>
          )}
        </div>
      ) : cfg.progress === 'percent' && s.status !== 'completed' && s.progress_percent != null ? (
        <div className="mt-4">
          <ProgressBar value={s.progress_percent} />
        </div>
      ) : null}

      {s.status !== 'completed' && cfg.progress !== 'pages' && (
        <Button variant="secondary" size="sm" icon="check" className="mt-3" onClick={() => setStatus('completed')}>
          Mark as read
        </Button>
      )}

      <SectionTitle
        action={
          <Button size="sm" variant="ghost" icon="plus" onClick={() => ui.editEntry({ kind: 'thought' }, [s.id])}>
            Add
          </Button>
        }
      >
        Thoughts & quotes ({entries.length})
      </SectionTitle>
      {entries.length === 0 ? (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" icon="bulb" onClick={() => ui.editEntry({ kind: 'thought' }, [s.id])}>
            Thought
          </Button>
          <Button variant="secondary" icon="quote" onClick={() => ui.editEntry({ kind: 'quote' }, [s.id])}>
            Quote
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((e) => (
            <EntryCard key={e.id} entry={e} showSources={store.sourcesForEntry(e.id).length > 1} />
          ))}
        </div>
      )}

      <SectionTitle>Summaries</SectionTitle>
      <div className="space-y-2">
        {summaries.map((sum) => (
          <Link key={sum.id} to={`/summaries/${sum.id}`} className="flex items-center justify-between rounded-2xl border border-ink-200/70 bg-white p-4 dark:border-ink-800 dark:bg-ink-900">
            <div>
              <p className="font-medium">{sum.title || (sum.scope === 'chapter' ? 'Chapter summary' : 'Summary')}</p>
              <p className="text-xs text-ink-500">
                {SUMMARY_TEMPLATES[sum.template]?.label ?? 'Free'} template · edited {relDate(sum.updated_at)}
              </p>
            </div>
            <Icon name="chevron" className="w-4 h-4 text-ink-400" />
          </Link>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon="summaries" onClick={() => newSummary(cfg.summaryTemplate)}>
            New summary ({SUMMARY_TEMPLATES[cfg.summaryTemplate].label} template)
          </Button>
          {cfg.summaryTemplate !== 'free' && (
            <Button variant="ghost" size="sm" onClick={() => newSummary('free')}>
              Free text
            </Button>
          )}
        </div>
      </div>

      {collections.length > 0 && (
        <>
          <SectionTitle>In collections</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {collections.map((c) => (
              <Link key={c.id} to={`/collections/${c.id}`} className="rounded-xl bg-white px-3 py-1.5 text-sm ring-1 ring-ink-200/70 dark:bg-ink-900 dark:ring-ink-800">
                {c.title}
              </Link>
            ))}
          </div>
        </>
      )}

      <SectionTitle
        action={
          <Button
            size="sm"
            variant="ghost"
            icon="copy"
            onClick={async () => {
              if (await copyText(citation)) ui.toast('Reference copied');
            }}
          >
            Copy
          </Button>
        }
      >
        Reference (APA)
      </SectionTitle>
      <p className="select-all rounded-2xl bg-white p-4 font-serif text-[15px] leading-relaxed ring-1 ring-ink-200/70 dark:bg-ink-900 dark:ring-ink-800">{citation}</p>

      {detailRows.length > 0 && (
        <>
          <SectionTitle>Details</SectionTitle>
          <dl className="divide-y divide-ink-200/70 rounded-2xl bg-white px-4 ring-1 ring-ink-200/70 dark:divide-ink-800 dark:bg-ink-900 dark:ring-ink-800">
            {detailRows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5 text-sm">
                <dt className="text-ink-500">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  );
}
