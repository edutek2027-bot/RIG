import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Category, Collection, Entry, RigData, Source, Summary, Tag } from '../types';
import { DEFAULT_CATEGORIES } from '../sourceTypes';
import { EMPTY, allAsOps, applyRemote, clearLocal, isCloudConfigured, loadLocal, loadRemote, saveLocal, supabase, type Op } from './backend';
import { uid, now } from '../lib/util';

export type Mode = 'local' | 'cloud';

interface Store {
  data: RigData;
  ready: boolean;
  mode: Mode;
  session: Session | null;
  syncError: string | null;
  // sources
  saveSource: (s: Partial<Source> & { title: string }, tagNames?: string[]) => Source;
  deleteSource: (id: string) => void;
  // entries
  saveEntry: (e: Partial<Entry> & { text: string }, sourceIds?: string[], tagNames?: string[]) => Entry;
  deleteEntry: (id: string) => void;
  toggleFavorite: (id: string) => void;
  // summaries
  saveSummary: (s: Partial<Summary> & { source_id: string }) => Summary;
  deleteSummary: (id: string) => void;
  // collections
  saveCollection: (c: Partial<Collection> & { title: string }) => Collection;
  deleteCollection: (id: string) => void;
  addToCollection: (collectionId: string, item: { source_id?: string; entry_id?: string }) => void;
  removeFromCollection: (itemId: string) => void;
  // categories
  addCategory: (name: string) => Category;
  renameCategory: (id: string, name: string) => void;
  deleteCategory: (id: string) => void;
  // misc
  importData: (d: RigData) => void;
  deleteAllData: () => Promise<void>;
  uploadLocalToCloud: () => Promise<number>;
  signOut: () => Promise<void>;
  // derived helpers
  tagsFor: (target: { source_id?: string; entry_id?: string }) => Tag[];
  sourcesForEntry: (entryId: string) => Source[];
  entriesForSource: (sourceId: string) => Entry[];
}

const Ctx = createContext<Store | null>(null);

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
};

function seed(): RigData {
  return { ...EMPTY, categories: DEFAULT_CATEGORIES.map((name) => ({ id: uid(), name })) };
}

const norm = (s: string) => s.trim().replace(/^#/, '').trim();

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<RigData>(EMPTY);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const ref = useRef<RigData>(EMPTY);
  const mode: Mode = isCloudConfigured && session ? 'cloud' : 'local';
  const modeRef = useRef<Mode>(mode);
  modeRef.current = mode;

  /* ---------- loading ---------- */
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setReady(false);
      let d: RigData;
      if (mode === 'cloud') {
        try {
          d = await loadRemote();
          if (d.categories.length === 0) {
            const cats = seed().categories;
            d = { ...d, categories: cats };
            await applyRemote(cats.map((row) => ({ kind: 'upsert', table: 'categories', row })));
          }
          setSyncError(null);
        } catch (e) {
          setSyncError(e instanceof Error ? e.message : String(e));
          d = EMPTY;
        }
      } else {
        d = loadLocal() ?? seed();
        saveLocal(d);
      }
      if (cancelled) return;
      ref.current = d;
      setData(d);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, session?.user.id]);

  /* ---------- commit ---------- */
  const commit = useCallback((mutate: (d: RigData) => { next: RigData; ops: Op[] }) => {
    const { next, ops } = mutate(ref.current);
    ref.current = next;
    setData(next);
    if (modeRef.current === 'local') {
      saveLocal(next);
    } else {
      applyRemote(ops)
        .then(() => setSyncError(null))
        .catch((e) => setSyncError(e instanceof Error ? e.message : String(e)));
    }
  }, []);

  /* ---------- tags ---------- */
  const tagOps = (d: RigData, target: { source_id?: string; entry_id?: string }, names: string[]) => {
    const ops: Op[] = [];
    const tags = [...d.tags];
    const wanted = Array.from(new Set(names.map(norm).filter(Boolean)));
    const wantedIds = wanted.map((n) => {
      let t = tags.find((x) => x.name.toLowerCase() === n.toLowerCase());
      if (!t) {
        t = { id: uid(), name: n };
        tags.push(t);
        ops.push({ kind: 'upsert', table: 'tags', row: t });
      }
      return t.id;
    });
    const isTarget = (tg: { source_id: string | null; entry_id: string | null }) =>
      target.source_id ? tg.source_id === target.source_id : tg.entry_id === target.entry_id;
    const existing = d.taggings.filter(isTarget);
    const keep = existing.filter((tg) => wantedIds.includes(tg.tag_id));
    existing
      .filter((tg) => !wantedIds.includes(tg.tag_id))
      .forEach((tg) => ops.push({ kind: 'delete', table: 'taggings', id: tg.id }));
    const added = wantedIds
      .filter((id) => !keep.some((k) => k.tag_id === id))
      .map((tag_id) => ({ id: uid(), tag_id, source_id: target.source_id ?? null, entry_id: target.entry_id ?? null }));
    added.forEach((row) => ops.push({ kind: 'upsert', table: 'taggings', row }));
    const taggings = [...d.taggings.filter((tg) => !isTarget(tg)), ...keep, ...added];
    return { tags, taggings, ops };
  };

  /* ---------- actions ---------- */
  const store = useMemo<Store>(() => {
    const saveSource: Store['saveSource'] = (input, tagNames) => {
      let saved!: Source;
      commit((d) => {
        const prev = input.id ? d.sources.find((s) => s.id === input.id) : undefined;
        const base: Source = prev ?? {
          id: uid(),
          type: 'book',
          title: '',
          authors: '',
          publication: '',
          published_at: '',
          url: '',
          doi: '',
          isbn: '',
          total_pages: null,
          current_page: null,
          progress_percent: null,
          status: 'to_read',
          category_id: null,
          cover_url: '',
          started_at: '',
          finished_at: '',
          rating: null,
          details: {},
          created_at: now(),
          updated_at: now(),
        };
        saved = { ...base, ...input, id: base.id, created_at: base.created_at, updated_at: now() };
        const sources = prev ? d.sources.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...d.sources];
        const ops: Op[] = [{ kind: 'upsert', table: 'sources', row: saved }];
        let next: RigData = { ...d, sources };
        if (tagNames) {
          const t = tagOps(next, { source_id: saved.id }, tagNames);
          next = { ...next, tags: t.tags, taggings: t.taggings };
          ops.push(...t.ops);
        }
        return { next, ops };
      });
      return saved;
    };

    const deleteSource: Store['deleteSource'] = (id) =>
      commit((d) => {
        const ops: Op[] = [];
        const rm = <T extends { id: string }>(table: keyof RigData, list: T[], pred: (x: T) => boolean) => {
          list.filter(pred).forEach((x) => ops.push({ kind: 'delete', table, id: x.id }));
          return list.filter((x) => !pred(x));
        };
        const next: RigData = {
          ...d,
          entry_sources: rm('entry_sources', d.entry_sources, (x) => x.source_id === id),
          summaries: rm('summaries', d.summaries, (x) => x.source_id === id),
          collection_items: rm('collection_items', d.collection_items, (x) => x.source_id === id),
          taggings: rm('taggings', d.taggings, (x) => x.source_id === id),
          sources: rm('sources', d.sources, (x) => x.id === id),
        };
        return { next, ops };
      });

    const saveEntry: Store['saveEntry'] = (input, sourceIds, tagNames) => {
      let saved!: Entry;
      commit((d) => {
        const prev = input.id ? d.entries.find((e) => e.id === input.id) : undefined;
        const base: Entry = prev ?? { id: uid(), kind: 'thought', text: '', location: '', is_favorite: false, created_at: now(), updated_at: now() };
        saved = { ...base, ...input, id: base.id, created_at: base.created_at, updated_at: now() };
        const entries = prev ? d.entries.map((e) => (e.id === saved.id ? saved : e)) : [saved, ...d.entries];
        const ops: Op[] = [{ kind: 'upsert', table: 'entries', row: saved }];
        let next: RigData = { ...d, entries };
        if (sourceIds) {
          const existing = d.entry_sources.filter((x) => x.entry_id === saved.id);
          existing.filter((x) => !sourceIds.includes(x.source_id)).forEach((x) => ops.push({ kind: 'delete', table: 'entry_sources', id: x.id }));
          const keep = existing.filter((x) => sourceIds.includes(x.source_id));
          const added = sourceIds
            .filter((sid) => !keep.some((k) => k.source_id === sid))
            .map((source_id) => ({ id: uid(), entry_id: saved.id, source_id }));
          added.forEach((row) => ops.push({ kind: 'upsert', table: 'entry_sources', row }));
          next = { ...next, entry_sources: [...d.entry_sources.filter((x) => x.entry_id !== saved.id), ...keep, ...added] };
        }
        if (tagNames) {
          const t = tagOps(next, { entry_id: saved.id }, tagNames);
          next = { ...next, tags: t.tags, taggings: t.taggings };
          ops.push(...t.ops);
        }
        return { next, ops };
      });
      return saved;
    };

    const deleteEntry: Store['deleteEntry'] = (id) =>
      commit((d) => {
        const ops: Op[] = [{ kind: 'delete', table: 'entries', id }];
        const drop = <T extends { id: string; entry_id: string | null }>(table: keyof RigData, list: T[]) => {
          list.filter((x) => x.entry_id === id).forEach((x) => ops.push({ kind: 'delete', table, id: x.id }));
          return list.filter((x) => x.entry_id !== id);
        };
        return {
          next: {
            ...d,
            entries: d.entries.filter((e) => e.id !== id),
            entry_sources: drop('entry_sources', d.entry_sources),
            collection_items: drop('collection_items', d.collection_items),
            taggings: drop('taggings', d.taggings),
          },
          ops,
        };
      });

    const toggleFavorite: Store['toggleFavorite'] = (id) =>
      commit((d) => {
        const e = d.entries.find((x) => x.id === id);
        if (!e) return { next: d, ops: [] };
        const u = { ...e, is_favorite: !e.is_favorite, updated_at: now() };
        return { next: { ...d, entries: d.entries.map((x) => (x.id === id ? u : x)) }, ops: [{ kind: 'upsert', table: 'entries', row: u }] };
      });

    const saveSummary: Store['saveSummary'] = (input) => {
      let saved!: Summary;
      commit((d) => {
        const prev = input.id ? d.summaries.find((s) => s.id === input.id) : undefined;
        const base: Summary = prev ?? { id: uid(), source_id: input.source_id, template: 'free', title: '', scope: 'whole', sections: [], created_at: now(), updated_at: now() };
        saved = { ...base, ...input, id: base.id, created_at: base.created_at, updated_at: now() };
        const summaries = prev ? d.summaries.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...d.summaries];
        return { next: { ...d, summaries }, ops: [{ kind: 'upsert', table: 'summaries', row: saved }] };
      });
      return saved;
    };

    const deleteSummary: Store['deleteSummary'] = (id) =>
      commit((d) => ({ next: { ...d, summaries: d.summaries.filter((s) => s.id !== id) }, ops: [{ kind: 'delete', table: 'summaries', id }] }));

    const saveCollection: Store['saveCollection'] = (input) => {
      let saved!: Collection;
      commit((d) => {
        const prev = input.id ? d.collections.find((c) => c.id === input.id) : undefined;
        const base: Collection = prev ?? { id: uid(), title: '', description: '', synthesis_note: '', created_at: now(), updated_at: now() };
        saved = { ...base, ...input, id: base.id, created_at: base.created_at, updated_at: now() };
        const collections = prev ? d.collections.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...d.collections];
        return { next: { ...d, collections }, ops: [{ kind: 'upsert', table: 'collections', row: saved }] };
      });
      return saved;
    };

    const deleteCollection: Store['deleteCollection'] = (id) =>
      commit((d) => {
        const ops: Op[] = [{ kind: 'delete', table: 'collections', id }];
        d.collection_items.filter((x) => x.collection_id === id).forEach((x) => ops.push({ kind: 'delete', table: 'collection_items', id: x.id }));
        return {
          next: { ...d, collections: d.collections.filter((c) => c.id !== id), collection_items: d.collection_items.filter((x) => x.collection_id !== id) },
          ops,
        };
      });

    const addToCollection: Store['addToCollection'] = (collection_id, item) =>
      commit((d) => {
        const exists = d.collection_items.some(
          (x) => x.collection_id === collection_id && ((item.source_id && x.source_id === item.source_id) || (item.entry_id && x.entry_id === item.entry_id)),
        );
        if (exists) return { next: d, ops: [] };
        const row = { id: uid(), collection_id, source_id: item.source_id ?? null, entry_id: item.entry_id ?? null };
        return { next: { ...d, collection_items: [...d.collection_items, row] }, ops: [{ kind: 'upsert', table: 'collection_items', row }] };
      });

    const removeFromCollection: Store['removeFromCollection'] = (id) =>
      commit((d) => ({ next: { ...d, collection_items: d.collection_items.filter((x) => x.id !== id) }, ops: [{ kind: 'delete', table: 'collection_items', id }] }));

    const addCategory: Store['addCategory'] = (name) => {
      const c = { id: uid(), name: name.trim() };
      commit((d) => ({ next: { ...d, categories: [...d.categories, c] }, ops: [{ kind: 'upsert', table: 'categories', row: c }] }));
      return c;
    };

    const renameCategory: Store['renameCategory'] = (id, name) =>
      commit((d) => {
        const c = { id, name: name.trim() };
        return { next: { ...d, categories: d.categories.map((x) => (x.id === id ? c : x)) }, ops: [{ kind: 'upsert', table: 'categories', row: c }] };
      });

    const deleteCategory: Store['deleteCategory'] = (id) =>
      commit((d) => {
        const ops: Op[] = [];
        const sources = d.sources.map((s) => {
          if (s.category_id !== id) return s;
          const u = { ...s, category_id: null };
          ops.push({ kind: 'upsert', table: 'sources', row: u });
          return u;
        });
        ops.push({ kind: 'delete', table: 'categories', id });
        return { next: { ...d, sources, categories: d.categories.filter((c) => c.id !== id) }, ops };
      });

    const importData: Store['importData'] = (incoming) =>
      commit((d) => {
        const merged = { ...d } as RigData;
        const ops: Op[] = [];
        (Object.keys(EMPTY) as (keyof RigData)[]).forEach((t) => {
          const have = new Set((d[t] as { id: string }[]).map((x) => x.id));
          const add = ((incoming[t] ?? []) as { id: string }[]).filter((x) => x && x.id && !have.has(x.id));
          (merged as unknown as Record<string, unknown[]>)[t] = [...(d[t] as unknown[]), ...add];
          add.forEach((row) => ops.push({ kind: 'upsert', table: t, row }));
        });
        return { next: merged, ops };
      });

    const deleteAllData: Store['deleteAllData'] = async () => {
      const d = ref.current;
      if (modeRef.current === 'cloud') {
        const ops: Op[] = (Object.keys(EMPTY) as (keyof RigData)[]).flatMap((t) =>
          (d[t] as { id: string }[]).map((x) => ({ kind: 'delete' as const, table: t, id: x.id })),
        );
        await applyRemote(ops);
      }
      clearLocal();
      const fresh = seed();
      ref.current = fresh;
      setData(fresh);
      if (modeRef.current === 'local') saveLocal(fresh);
      else await applyRemote(fresh.categories.map((row) => ({ kind: 'upsert', table: 'categories', row })));
    };

    const uploadLocalToCloud: Store['uploadLocalToCloud'] = async () => {
      const local = loadLocal();
      if (!local || modeRef.current !== 'cloud') return 0;
      // skip local default categories whose names already exist in the cloud
      const cloudCats = ref.current.categories;
      const catMap = new Map<string, string>();
      local.categories.forEach((c) => {
        const hit = cloudCats.find((x) => x.name.toLowerCase() === c.name.toLowerCase());
        if (hit) catMap.set(c.id, hit.id);
      });
      const fixed: RigData = {
        ...local,
        categories: local.categories.filter((c) => !catMap.has(c.id)),
        sources: local.sources.map((s) => (s.category_id && catMap.has(s.category_id) ? { ...s, category_id: catMap.get(s.category_id)! } : s)),
      };
      await applyRemote(allAsOps(fixed));
      const fresh = await loadRemote();
      ref.current = fresh;
      setData(fresh);
      return fixed.sources.length + fixed.entries.length;
    };

    const signOut = async () => {
      await supabase?.auth.signOut();
    };

    const tagsFor: Store['tagsFor'] = (target) => {
      const ids = data.taggings
        .filter((tg) => (target.source_id ? tg.source_id === target.source_id : tg.entry_id === target.entry_id))
        .map((tg) => tg.tag_id);
      return data.tags.filter((t) => ids.includes(t.id));
    };
    const sourcesForEntry: Store['sourcesForEntry'] = (entryId) => {
      const ids = data.entry_sources.filter((x) => x.entry_id === entryId).map((x) => x.source_id);
      return data.sources.filter((s) => ids.includes(s.id));
    };
    const entriesForSource: Store['entriesForSource'] = (sourceId) => {
      const ids = new Set(data.entry_sources.filter((x) => x.source_id === sourceId).map((x) => x.entry_id));
      return data.entries.filter((e) => ids.has(e.id));
    };

    return {
      data,
      ready,
      mode,
      session,
      syncError,
      saveSource,
      deleteSource,
      saveEntry,
      deleteEntry,
      toggleFavorite,
      saveSummary,
      deleteSummary,
      saveCollection,
      deleteCollection,
      addToCollection,
      removeFromCollection,
      addCategory,
      renameCategory,
      deleteCategory,
      importData,
      deleteAllData,
      uploadLocalToCloud,
      signOut,
      tagsFor,
      sourcesForEntry,
      entriesForSource,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, ready, mode, session, syncError, commit]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
