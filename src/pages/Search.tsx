import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { SourceRow } from '../components/Cards';
import { Button, Chip, Empty, Input, PageHeader, SectionTitle, TypeIcon } from '../components/ui';
import { Icon } from '../components/Icon';
import { sectionLabel } from '../sourceTypes';
import { cx } from '../lib/util';
import { useT } from '../i18n';
import type { Entry } from '../types';

type Scope = '' | 'sources' | 'notes' | 'quotes' | 'summaries' | 'favs';

const norm = (s: string) => s.toLocaleLowerCase();

/** Show a piece of text around the first match, with the match highlighted. */
function Snippet({ text, q, max = 160 }: { text: string; q: string; max?: number }) {
  const low = norm(text);
  const needle = norm(q.trim());
  const i = needle ? low.indexOf(needle) : -1;
  if (i < 0 || low.length !== text.length) {
    return <>{text.length > max ? text.slice(0, max) + '…' : text}</>;
  }
  const start = Math.max(0, i - 50);
  const end = Math.min(text.length, i + needle.length + max - 50);
  return (
    <>
      {start > 0 && '…'}
      {text.slice(start, i)}
      <mark className="rounded bg-amber-200/70 px-0.5 text-inherit dark:bg-amber-500/30">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length, end)}
      {end < text.length && '…'}
    </>
  );
}

/** Search across everything you have saved – and, when idle, a little inspiration. */
export function Search() {
  const { data, sourcesForEntry } = useStore();
  const ui = useUI();
  const t = useT();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const scope = (params.get('scope') as Scope) || '';
  const tag = params.get('tag') || '';
  const setScope = (s: Scope) => {
    const p = new URLSearchParams(params);
    if (s && s !== scope) p.set('scope', s);
    else p.delete('scope');
    setParams(p, { replace: true });
  };
  const setTag = (id: string) => {
    const p = new URLSearchParams(params);
    if (id && id !== tag) p.set('tag', id);
    else p.delete('tag');
    setParams(p, { replace: true });
  };

  const needle = norm(q.trim());
  const searching = needle.length > 0 || !!scope || !!tag;
  const want = (s: Scope) => !scope || scope === s;

  const tagged = useMemo(() => {
    if (!tag) return null;
    const ids = data.taggings.filter((x) => x.tag_id === tag);
    return { entries: new Set(ids.map((x) => x.entry_id)), sources: new Set(ids.map((x) => x.source_id)) };
  }, [data.taggings, tag]);

  const results = useMemo(() => {
    const has = (s: string) => !needle || norm(s).includes(needle);
    const sources =
      want('sources')
        ? data.sources.filter((s) => (!tagged || tagged.sources.has(s.id)) && has(`${s.title} ${s.authors} ${s.publication}`))
        : [];
    const entries = data.entries
      .filter((e) => {
        if (scope === 'sources' || scope === 'summaries') return false;
        if (scope === 'quotes' && e.kind !== 'quote') return false;
        if (scope === 'notes' && e.kind === 'quote') return false;
        if (scope === 'favs' && !e.is_favorite) return false;
        if (tagged && !tagged.entries.has(e.id)) return false;
        return has(`${e.text} ${e.location}`);
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const summaries =
      want('summaries') && !tagged && scope !== 'favs'
        ? data.summaries
            .map((s) => {
              const src = data.sources.find((x) => x.id === s.source_id);
              const hit = s.sections.find((x) => x.text.trim() && has(x.text)) ?? (has(`${src?.title ?? ''} ${s.title}`) ? s.sections.find((x) => x.text.trim()) : undefined);
              return { s, src, hit, match: !!hit || has(`${src?.title ?? ''} ${s.title}`) };
            })
            .filter((x) => x.match)
        : [];
    return { sources, entries, summaries };
  }, [data, needle, scope, tagged]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = results.sources.length + results.entries.length + results.summaries.length;

  const openEntry = (e: Entry) => {
    const src = sourcesForEntry(e.id)[0];
    if (src) navigate(`/library/${src.id}`);
    else ui.editEntry(e);
  };

  const SCOPES: { id: Scope; label: string; icon?: Parameters<typeof Chip>[0]['icon'] }[] = [
    { id: 'sources', label: t('search.sources'), icon: 'library' },
    { id: 'notes', label: t('search.notes'), icon: 'bulb' },
    { id: 'quotes', label: t('search.quotes'), icon: 'quote' },
    { id: 'summaries', label: t('search.summaries'), icon: 'summaries' },
    { id: 'favs', label: t('notes.favourites'), icon: 'star' },
  ];

  return (
    <div>
      <PageHeader title={t('nav.search')} subtitle={t('search.hint')} />

      <div className="relative mb-3">
        <Icon name="search" className="absolute left-3.5 top-1/2 w-5 h-5 -translate-y-1/2 text-ink-400" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search.ph')}
          className="!py-3 pl-11 !text-[17px]"
          type="search"
          enterKeyHint="search"
        />
      </div>

      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        <Chip active={!scope} onClick={() => setScope('')}>
          {t('search.all')}
        </Chip>
        {SCOPES.map((s) => (
          <Chip key={s.id} icon={s.icon} active={scope === s.id} onClick={() => setScope(s.id)}>
            {s.label}
          </Chip>
        ))}
      </div>

      {tag && (
        <button onClick={() => setTag('')} className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-sm text-sage-800 dark:bg-sage-900/50 dark:text-sage-200">
          #{data.tags.find((x) => x.id === tag)?.name} <Icon name="close" className="w-3.5 h-3.5" />
        </button>
      )}

      {!searching ? (
        <Idle onTag={setTag} />
      ) : total === 0 ? (
        <Empty icon="search" title={needle ? t('search.none', { q: q.trim() }) : t('search.emptyKind')} />
      ) : (
        <div>
          {needle && <p className="mb-2 text-sm text-ink-500">{t('search.results', { n: total })}</p>}

          {results.sources.length > 0 && (
            <Group title={t('search.sources')} show={!scope}>
              <div className="space-y-2">
                {results.sources.map((s) => (
                  <SourceRow key={s.id} source={s} />
                ))}
              </div>
            </Group>
          )}

          {results.entries.length > 0 && (
            <Group title={scope === 'quotes' ? t('search.quotes') : t('search.notesQuotes')} show={!scope}>
              <div className="space-y-2">
                {results.entries.map((e) => {
                  const src = sourcesForEntry(e.id)[0];
                  const quote = e.kind === 'quote';
                  return (
                    <button
                      key={e.id}
                      onClick={() => openEntry(e)}
                      className="block w-full rounded-2xl bg-white p-4 text-left ring-1 ring-ink-200/60 transition hover:ring-ink-300 dark:bg-ink-900 dark:ring-ink-800"
                    >
                      <p className={cx('text-[15px] leading-relaxed', quote && 'font-serif italic')}>
                        {quote && '„'}
                        <Snippet text={e.text} q={q} />
                        {quote && '“'}
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-400">
                        <Icon name={quote ? 'quote' : 'bulb'} className="w-3.5 h-3.5" />
                        {src ? src.title : t('notes.noSource')}
                        {e.location ? ` · ${e.location}` : ''}
                        {e.is_favorite && <Icon name="star" filled className="ml-1 w-3.5 h-3.5 text-amber-500" />}
                      </p>
                    </button>
                  );
                })}
              </div>
            </Group>
          )}

          {results.summaries.length > 0 && (
            <Group title={t('search.summaries')} show={!scope}>
              <div className="space-y-2">
                {results.summaries.map(({ s, src, hit }) => (
                  <Link key={s.id} to={`/summaries/${s.id}`} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">
                    {src && <TypeIcon type={src.type} />}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{src?.title ?? t('notes.unknown')}</p>
                      {hit && (
                        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
                          <span className="text-ink-400">{sectionLabel(t, s.template, hit)}: </span>
                          <Snippet text={hit.text} q={q} max={140} />
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </Group>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ title, show, children }: { title: string; show: boolean; children: ReactNode }) {
  return (
    <section className="mb-6">
      {show && <SectionTitle>{title}</SectionTitle>}
      {children}
    </section>
  );
}

/** Nothing typed yet: a random quote or note to rediscover, and your tags. */
function Idle({ onTag }: { onTag: (id: string) => void }) {
  const { data, sourcesForEntry } = useStore();
  const ui = useUI();
  const t = useT();
  const navigate = useNavigate();
  const pool = useMemo(() => {
    const quotes = data.entries.filter((e) => e.kind === 'quote');
    return quotes.length >= 3 ? quotes : data.entries;
  }, [data.entries]);
  const [seed, setSeed] = useState(() => Math.random());
  const pick = pool.length ? pool[Math.floor(seed * pool.length) % pool.length] : null;
  const src = pick ? sourcesForEntry(pick.id)[0] : undefined;
  const usedTags = data.tags.filter((x) => data.taggings.some((g) => g.tag_id === x.id));

  return (
    <div>
      <SectionTitle
        action={
          pool.length > 1 ? (
            <button onClick={() => setSeed(Math.random())} className="flex items-center gap-1 text-sm text-sage-700 dark:text-sage-300">
              <Icon name="shuffle" className="w-4 h-4" /> {t('search.another')}
            </button>
          ) : undefined
        }
      >
        {t('search.inspire')}
      </SectionTitle>
      {pick ? (
        <button
          onClick={() => (src ? navigate(`/library/${src.id}`) : ui.editEntry(pick))}
          className="block w-full rounded-3xl bg-sage-700 px-6 py-7 text-left text-white shadow-sm dark:bg-sage-800"
        >
          <Icon name={pick.kind === 'quote' ? 'quote' : 'bulb'} className="mb-3 w-6 h-6 text-amber-300" />
          <p className={cx('text-[18px] leading-relaxed', pick.kind === 'quote' && 'font-serif italic')}>
            {pick.text.length > 320 ? pick.text.slice(0, 320) + '…' : pick.text}
          </p>
          {src && (
            <p className="mt-4 text-sm text-white/70">
              — {src.authors ? `${src.authors}, ` : ''}
              {src.title}
            </p>
          )}
        </button>
      ) : (
        <div className="rounded-3xl border border-dashed border-ink-200 px-6 py-8 text-center text-sm text-ink-500 dark:border-ink-800">{t('search.inspireEmpty')}</div>
      )}

      {usedTags.length > 0 && (
        <>
          <SectionTitle>{t('search.tags')}</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {usedTags.map((x) => (
              <Chip key={x.id} onClick={() => onTag(x.id)}>
                #{x.name}
              </Chip>
            ))}
          </div>
        </>
      )}

      <div className="mt-10 text-center">
        <Button variant="ghost" icon="plus" onClick={() => ui.editEntry({ kind: 'thought' })}>
          {t('search.freeNote')}
        </Button>
      </div>
    </div>
  );
}
