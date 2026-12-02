import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { SourceRow, SourceTile } from '../components/Cards';
import { Button, Chip, Empty, IconButton, Input, PageHeader, Select } from '../components/ui';
import { Icon } from '../components/Icon';
import { SOURCE_TYPES, STATUSES } from '../sourceTypes';
import type { ReadingStatus, SourceType } from '../types';

type Sort = 'recent' | 'title' | 'author' | 'published';

function getView(): 'grid' | 'list' {
  try {
    return (localStorage.getItem('rig.libraryView') as 'grid' | 'list') || 'list';
  } catch {
    return 'list';
  }
}

export function Library() {
  const { data, tagsFor } = useStore();
  const ui = useUI();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [view, setView] = useState<'grid' | 'list'>(getView);
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState<Sort>('recent');

  const type = (params.get('type') as SourceType) || '';
  const status = (params.get('status') as ReadingStatus) || '';
  const cat = params.get('category') || '';
  const tag = params.get('tag') || '';
  const pub = params.get('publication') || '';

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

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const tagSources = tag ? new Set(data.taggings.filter((t) => t.tag_id === tag && t.source_id).map((t) => t.source_id)) : null;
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

  const activeFilters = [cat, tag, pub].filter(Boolean).length;

  return (
    <div>
      <PageHeader
        title="My Library"
        subtitle={`${data.sources.length} ${data.sources.length === 1 ? 'source' : 'sources'} – books, articles, studies and more`}
        actions={
          <>
            <IconButton icon="list" label="List view" active={view === 'list'} onClick={() => changeView('list')} />
            <IconButton icon="grid" label="Gallery view" active={view === 'grid'} onClick={() => changeView('grid')} />
          </>
        }
      />

      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Icon name="search" className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, author, medium…" className="pl-9" type="search" />
        </div>
        <Button variant="secondary" onClick={() => setShowFilters((f) => !f)} aria-expanded={showFilters}>
          <Icon name="tag" className="w-4 h-4" />
          {activeFilters ? activeFilters : ''}
        </Button>
      </div>

      <div className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        <Chip active={!type} onClick={() => setParam('type', '')}>
          All types
        </Chip>
        {SOURCE_TYPES.filter((t) => data.sources.some((s) => s.type === t.id) || type === t.id).map((t) => (
          <Chip key={t.id} icon={t.icon} active={type === t.id} onClick={() => setParam('type', type === t.id ? '' : t.id)}>
            {t.short}
          </Chip>
        ))}
      </div>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        <Chip active={!status} onClick={() => setParam('status', '')}>
          Any status
        </Chip>
        {STATUSES.map((s) => (
          <Chip key={s.id} active={status === s.id} onClick={() => setParam('status', status === s.id ? '' : s.id)}>
            {s.label}
          </Chip>
        ))}
      </div>

      {showFilters && (
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-white p-3 ring-1 ring-ink-200/70 dark:bg-ink-900 dark:ring-ink-800 sm:grid-cols-4">
          <Select value={cat} onChange={(e) => setParam('category', e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select value={tag} onChange={(e) => setParam('tag', e.target.value)} aria-label="Tag">
            <option value="">All tags</option>
            {data.tags.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.name}
              </option>
            ))}
          </Select>
          <Select value={pub} onChange={(e) => setParam('publication', e.target.value)} aria-label="Medium">
            <option value="">All media / publishers</option>
            {publications.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
            <option value="recent">Recently edited</option>
            <option value="title">Title A–Z</option>
            <option value="author">Author A–Z</option>
            <option value="published">Publication date</option>
          </Select>
        </div>
      )}

      {data.sources.length === 0 ? (
        <Empty
          icon="library"
          title="Your library is empty"
          text="A single good article is just as valuable as a whole book. Add whatever you are reading."
          action={<Button icon="plus" onClick={() => ui.editSource()}>Add a source</Button>}
        />
      ) : list.length === 0 ? (
        <Empty icon="search" title="Nothing matches" text="Try another filter or search term." />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-5">
          {list.map((s) => (
            <SourceTile key={s.id} source={s} />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {list.map((s) => (
            <SourceRow
              key={s.id}
              source={s}
              right={
                tagsFor({ source_id: s.id }).length ? (
                  <span className="hidden shrink-0 text-xs text-ink-400 sm:block">{tagsFor({ source_id: s.id }).map((t) => `#${t.name}`).join(' ')}</span>
                ) : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
