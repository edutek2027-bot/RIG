import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { EntryCard } from '../components/Cards';
import { Button, Chip, Empty, Input, PageHeader, Select, TypeIcon } from '../components/ui';
import { Icon } from '../components/Icon';
import { newSections, sectionLabel, typeConfig, typeShort } from '../sourceTypes';
import { cx, monthName, relDate } from '../lib/util';
import { useT } from '../i18n';

type Tab = 'summaries' | 'notes';

/** One place for everything you write: summaries plus notes & quotes. */
export function Notes() {
  const [params, setParams] = useSearchParams();
  const t = useT();
  const tab: Tab = params.get('tab') === 'notes' ? 'notes' : 'summaries';
  const setTab = (x: Tab) => setParams(x === 'summaries' ? {} : { tab: x }, { replace: true });

  return (
    <div>
      <PageHeader title={t('nav.notes')} subtitle={t('notes.subtitle')} />
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-ink-100 p-1 dark:bg-ink-900">
        {(['summaries', 'notes'] as Tab[]).map((x) => (
          <button
            key={x}
            onClick={() => setTab(x)}
            className={cx('rounded-lg py-2 text-sm font-medium transition', tab === x ? 'bg-white text-ink-900 shadow-sm dark:bg-ink-800 dark:text-ink-50' : 'text-ink-500')}
          >
            {t(x === 'summaries' ? 'notes.summaries' : 'notes.notes')}
          </button>
        ))}
      </div>
      {tab === 'summaries' ? <SummaryList /> : <NoteList />}
    </div>
  );
}

function SummaryList() {
  const { data, saveSummary } = useStore();
  const t = useT();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [picker, setPicker] = useState(false);

  const list = useMemo(() => {
    const needle = q.toLowerCase();
    return data.summaries
      .map((s) => ({ s, src: data.sources.find((x) => x.id === s.source_id) }))
      .filter(({ s, src }) => !needle || `${src?.title} ${s.title} ${s.sections.map((x) => x.text).join(' ')}`.toLowerCase().includes(needle))
      .sort((a, b) => b.s.updated_at.localeCompare(a.s.updated_at));
  }, [data.summaries, data.sources, q]);

  const start = (sourceId: string) => {
    const src = data.sources.find((x) => x.id === sourceId);
    if (!src) return;
    const tpl = typeConfig(src.type).summaryTemplate;
    const sum = saveSummary({ source_id: src.id, template: tpl, sections: newSections(tpl) });
    navigate(`/summaries/${sum.id}`);
  };

  return (
    <div>
      {data.sources.length > 0 && (
        <div className="mb-4">
          {picker ? (
            <Select defaultValue="" onChange={(e) => e.target.value && start(e.target.value)} autoFocus aria-label={t('notes.choose')}>
              <option value="">{t('notes.chooseOpt')}</option>
              {data.sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {typeShort(t, s.type)}: {s.title}
                </option>
              ))}
            </Select>
          ) : (
            <Button variant="secondary" icon="plus" className="w-full" onClick={() => setPicker(true)}>
              {t('src.writeSummary')}
            </Button>
          )}
        </div>
      )}

      {data.summaries.length > 4 && (
        <div className="relative mb-4">
          <Icon name="search" className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('c.search')} className="pl-9" type="search" />
        </div>
      )}

      {data.summaries.length === 0 ? (
        <Empty icon="summaries" title={t('notes.sumEmpty')} text={t('notes.sumEmptyText')} />
      ) : (
        <div className="space-y-2">
          {list.map(({ s, src }) => {
            const filled = s.sections.filter((x) => x.text.trim());
            return (
              <Link key={s.id} to={`/summaries/${s.id}`} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">
                {src && <TypeIcon type={src.type} />}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {src?.title ?? t('notes.unknown')}
                    {s.title ? <span className="text-ink-500"> – {s.title}</span> : null}
                  </p>
                  {filled[0] ? (
                    <p className="mt-1 line-clamp-2 text-sm text-ink-600 dark:text-ink-300">
                      <span className="text-ink-400">{sectionLabel(t, s.template, filled[0])}: </span>
                      {filled[0].text}
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-ink-400">
                    {t('notes.sections', { a: filled.length, b: s.sections.length })} · {relDate(s.updated_at, t)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

type NoteFilter = '' | 'quote' | 'note' | 'fav';

function NoteList() {
  const { data } = useStore();
  const ui = useUI();
  const t = useT();
  const [q, setQ] = useState('');
  const [f, setF] = useState<NoteFilter>('');
  const [source, setSource] = useState('');
  const [tag, setTag] = useState('');
  const [period, setPeriod] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const months = useMemo(() => Array.from(new Set(data.entries.map((e) => e.created_at.slice(0, 7)))).sort().reverse(), [data.entries]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const bySource = new Map<string, string[]>();
    data.entry_sources.forEach((x) => bySource.set(x.entry_id, [...(bySource.get(x.entry_id) ?? []), x.source_id]));
    const tagged = tag ? new Set(data.taggings.filter((x) => x.tag_id === tag && x.entry_id).map((x) => x.entry_id)) : null;
    return data.entries
      .filter((e) => {
        const srcs = bySource.get(e.id) ?? [];
        if (f === 'quote' && e.kind !== 'quote') return false;
        if (f === 'note' && e.kind === 'quote') return false;
        if (f === 'fav' && !e.is_favorite) return false;
        if (source === '__none' && srcs.length) return false;
        if (source && source !== '__none' && !srcs.includes(source)) return false;
        if (tagged && !tagged.has(e.id)) return false;
        if (period && !e.created_at.startsWith(period)) return false;
        if (needle && !`${e.text} ${e.location}`.toLowerCase().includes(needle)) return false;
        return true;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [data, q, f, source, tag, period]);

  const active = [source, tag, period].filter(Boolean).length;

  if (data.entries.length === 0) {
    return <Empty icon="summaries" title={t('notes.empty')} text={t('notes.emptyText')} action={<Button icon="plus" onClick={() => ui.editEntry({ kind: 'thought' })}>{t('notes.newNote')}</Button>} />;
  }

  return (
    <div>
      <Button variant="secondary" icon="plus" className="mb-4 w-full" onClick={() => ui.editEntry({ kind: 'thought' })}>
        {t('notes.newNote')}
      </Button>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Icon name="search" className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('c.search')} className="pl-9" type="search" />
        </div>
        <Button variant={active ? 'primary' : 'secondary'} onClick={() => setShowFilters((x) => !x)} aria-label={t('c.filter')}>
          <Icon name="tag" className="w-4 h-4" />
          {active || ''}
        </Button>
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        <Chip active={f === ''} onClick={() => setF('')}>
          {t('c.all')}
        </Chip>
        <Chip active={f === 'note'} icon="bulb" onClick={() => setF(f === 'note' ? '' : 'note')}>
          {t('kind.thought')}
        </Chip>
        <Chip active={f === 'quote'} icon="quote" onClick={() => setF(f === 'quote' ? '' : 'quote')}>
          {t('kind.quote')}
        </Chip>
        <Chip active={f === 'fav'} icon="star" onClick={() => setF(f === 'fav' ? '' : 'fav')}>
          {t('notes.favourites')}
        </Chip>
      </div>

      {showFilters && (
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Select value={source} onChange={(e) => setSource(e.target.value)} aria-label={t('add.source')}>
            <option value="">{t('notes.allSources')}</option>
            <option value="__none">{t('notes.noSource')}</option>
            {data.sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title.length > 40 ? s.title.slice(0, 40) + '…' : s.title}
              </option>
            ))}
          </Select>
          {data.tags.length > 0 && (
            <Select value={tag} onChange={(e) => setTag(e.target.value)} aria-label={t('sf.tags')}>
              <option value="">{t('lib.allTags')}</option>
              {data.tags.map((x) => (
                <option key={x.id} value={x.id}>
                  #{x.name}
                </option>
              ))}
            </Select>
          )}
          <Select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label={t('field.date')}>
            <option value="">{t('notes.anyTime')}</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </Select>
        </div>
      )}

      {list.length === 0 ? (
        <Empty icon="search" title={t('lib.noMatch')} />
      ) : (
        <div className="space-y-3">
          {list.map((e) => (
            <EntryCard key={e.id} entry={e} />
          ))}
        </div>
      )}
    </div>
  );
}
