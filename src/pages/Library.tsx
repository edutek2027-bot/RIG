import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { SourceRow, SourceTile } from '../components/Cards';
import { Button, Chip, Empty, IconButton, Input, PageHeader, Select } from '../components/ui';
import { Icon } from '../components/Icon';
import { SOURCE_TYPES, STATUSES, catLabel, statusLabel, typeShort } from '../sourceTypes';
import type { ReadingStatus, SourceType } from '../types';
import { useT } from '../i18n';
import { Collections } from './Collections';
import { cx } from '../lib/util';

type Sort = 'recent' | 'title' | 'author' | 'published';

function getView(): 'grid' | 'list' {
  try {
    return (localStorage.getItem('rig.libraryView') as 'grid' | 'list') || 'list';
  } catch {
    return 'list';
  }
}

export function Library() {
  const [params, setParams] = useSearchParams();
  const t = useT();
  const { data } = useStore();
  const tab = params.get('tab') === 'collections' ? 'collections' : 'sources';
  return (
    <div>
      <PageHeader title={t('nav.library')} subtitle={data.sources.length === 1 ? t('lib.count1') : t('lib.count', { n: data.sources.length })} />
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-ink-100 p-1 dark:bg-ink-900">
        {(['sources', 'collections'] as const).map((x) => (
          <button
            key={x}
            onClick={() => setParams(x === 'sources' ? {} : { tab: x }, { replace: true })}
            className={cx('rounded-lg py-2 text-sm font-medium transition', tab === x ? 'bg-white text-ink-900 shadow-sm dark:bg-ink-800 dark:text-ink-50' : 'text-ink-500')}
          >
            {t(x === 'sources' ? 'search.sources' : 'nav.collections')}
          </button>
        ))}
      </div>
      {tab === 'sources' ? <Sources /> : <Collections />}
    </div>
  );
}

function Sources() {
  const { data } = useStore();
  const ui = useUI();
  const t = useT();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [view, setView] = useState<'grid' | 'list'>(getView);
  const [sort, setSort] = useState<Sort>('recent');

  const type = (params.get('type') as SourceType) || '';
  const status = (params.get('status') as ReadingStatus) || '';
  const cat = params.get('category') || '';
  const tag = params.get('tag') || '';
  const pub = params.get('publication') || '';
  const [showFilters, setShowFilters] = useState(!!(status || cat || tag || pub));

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  const changeView = (v: 'grid' | 'list') => {
    setView(v);
    try {
      localStorage.setItem('rig.libraryView', v);
    } catch {
      /* ignore */
    }
  };

  const publications = useMemo(() => Array.from(new Set(data.sources.map((s) => s.publication).filter(Boolean))).sort(), [data.sources]);
  const usedTypes = SOURCE_TYPES.filter((x) => data.sources.some((s) => s.type === x.id) || type === x.id);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const tagSources = tag ? new Set(data.taggings.filter((x) => x.tag_id === tag && x.source_id).map((x) => x.source_id)) : null;
    const out = data.sources.filter(
      (s) =>
        (!type || s.type === type) &&
        (!status || s.status === status) &&
        (!cat || s.category_id === cat) &&
        (!pub || s.publication === pub) &&
        (!tagSources || tagSources.has(s.id)) &&
        (!needle || `${s.title} ${s.authors} ${s.publication} ${s.isbn} ${s.doi}`.toLowerCase().includes(needle)),
    );
    const by: Record<Sort, (a: (typeof out)[number], b: (typeof out)[number]) => number> = {
      recent: (a, b) => b.updated_at.localeCompare(a.updated_at),
      title: (a, b) => a.title.localeCompare(b.title),
      author: (a, b) => (a.authors || '~').localeCompare(b.authors || '~'),
      published: (a, b) => (b.published_at || '').localeCompare(a.published_at || ''),
    };
    return out.sort(by[sort]);
  }, [data.sources, data.taggings, q, type, status, cat, tag, pub, sort]);

  const activeFilters = [status, cat, tag, pub].filter(Boolean).length;

  return (
    <div>
      {data.sources.length > 0 && (
        <div className="mb-3 flex items-center justify-between">
          <Button size="sm" variant="secondary" icon="plus" onClick={() => ui.editSource()}>
            {t('home.addSource')}
          </Button>
          <div className="flex gap-1">
            <IconButton icon="list" label={t('lib.list')} active={view === 'list'} onClick={() => changeView('list')} />
            <IconButton icon="grid" label={t('lib.grid')} active={view === 'grid'} onClick={() => changeView('grid')} />
          </div>
        </div>
      )}

      {data.sources.length === 0 ? (
        <Empty icon="library" title={t('lib.empty')} text={t('lib.emptyText')} action={<Button icon="plus" onClick={() => ui.editSource()}>{t('home.addSource')}</Button>} />
      ) : (
        <>
          <div className="mb-3 flex gap-2">
            <div className="relative flex-1">
              <Icon name="search" className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-ink-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('lib.search')} className="pl-9" type="search" />
            </div>
            <Button variant={activeFilters ? 'primary' : 'secondary'} onClick={() => setShowFilters((f) => !f)} aria-expanded={showFilters} aria-label={t('c.filter')}>
              <Icon name="tag" className="w-4 h-4" />
              {activeFilters || ''}
            </Button>
          </div>

          {usedTypes.length > 1 && (
            <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
              <Chip active={!type} onClick={() => setParam('type', '')}>
                {t('lib.allTypes')}
              </Chip>
              {usedTypes.map((x) => (
                <Chip key={x.id} icon={x.icon} active={type === x.id} onClick={() => setParam('type', type === x.id ? '' : x.id)}>
                  {typeShort(t, x.id)}
                </Chip>
              ))}
            </div>
          )}

          {showFilters && (
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Select value={status} onChange={(e) => setParam('status', e.target.value)} aria-label={t('sf.status')}>
                <option value="">{t('lib.anyStatus')}</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel(t, s)}
                  </option>
                ))}
              </Select>
              <Select value={cat} onChange={(e) => setParam('category', e.target.value)} aria-label={t('sf.category')}>
                <option value="">{t('lib.allCats')}</option>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {catLabel(t, c.name)}
                  </option>
                ))}
              </Select>
              {data.tags.length > 0 && (
                <Select value={tag} onChange={(e) => setParam('tag', e.target.value)} aria-label={t('sf.tags')}>
                  <option value="">{t('lib.allTags')}</option>
                  {data.tags.map((x) => (
                    <option key={x.id} value={x.id}>
                      #{x.name}
                    </option>
                  ))}
                </Select>
              )}
              {publications.length > 0 && (
                <Select value={pub} onChange={(e) => setParam('publication', e.target.value)} aria-label={t('field.medium')}>
                  <option value="">{t('lib.allMedia')}</option>
                  {publications.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              )}
              <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
                <option value="recent">{t('lib.sort.recent')}</option>
                <option value="title">{t('lib.sort.title')}</option>
                <option value="author">{t('lib.sort.author')}</option>
                <option value="published">{t('lib.sort.published')}</option>
              </Select>
            </div>
          )}

          {list.length === 0 ? (
            <Empty icon="search" title={t('lib.noMatch')} />
          ) : view === 'grid' ? (
            <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-5">
              {list.map((s) => (
                <SourceTile key={s.id} source={s} />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {list.map((s) => (
                <SourceRow key={s.id} source={s} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
