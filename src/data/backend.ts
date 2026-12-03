import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { RigData } from '../types';

export type TableName = keyof RigData;

export type Op =
  | { kind: 'upsert'; table: TableName; row: object }
  | { kind: 'delete'; table: TableName; id: string };

export const EMPTY: RigData = {
  sources: [],
  entries: [],
  entry_sources: [],
  summaries: [],
  collections: [],
  collection_items: [],
  categories: [],
  tags: [],
  taggings: [],
};

const TABLES = Object.keys(EMPTY) as TableName[];

/* ---------------- Supabase (optional) ---------------- */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const isCloudConfigured = !!supabase;

export async function loadRemote(): Promise<RigData> {
  if (!supabase) return EMPTY;
  const out: RigData = { ...EMPTY };
  await Promise.all(
    TABLES.map(async (t) => {
      const { data, error } = await supabase.from(t).select('*');
      if (error) throw error;
      // strip user_id; keep everything else
      (out as unknown as Record<string, unknown[]>)[t] = (data ?? []).map((r: Record<string, unknown>) => {
        const { user_id: _u, ...rest } = r;
        return rest;
      });
    }),
  );
  return out;
}

// Parent tables first on upsert so foreign keys resolve; reverse order for deletes.
const ORDER: TableName[] = ['categories', 'tags', 'sources', 'entries', 'collections', 'summaries', 'entry_sources', 'collection_items', 'taggings'];

export async function applyRemote(ops: Op[]): Promise<void> {
  if (!supabase || ops.length === 0) return;
  const upserts = ops.filter((o) => o.kind === 'upsert') as Extract<Op, { kind: 'upsert' }>[];
  const deletes = ops.filter((o) => o.kind === 'delete') as Extract<Op, { kind: 'delete' }>[];
  for (const t of [...ORDER].reverse()) {
    const ids = deletes.filter((d) => d.table === t).map((d) => d.id);
    if (ids.length) {
      const { error } = await supabase.from(t).delete().in('id', ids);
      if (error) throw error;
    }
  }
  for (const t of ORDER) {
    const rows = upserts.filter((u) => u.table === t).map((u) => u.row);
    if (rows.length) {
      const { error } = await supabase.from(t).upsert(rows);
      if (error) throw error;
    }
  }
}

/* ---------------- Local storage ---------------- */

const LOCAL_KEY = 'rig.data.v1';

export function loadLocal(): RigData | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) ?? {};
    // Any missing or broken list falls back to empty instead of crashing the app.
    const out = { ...EMPTY } as RigData;
    (Object.keys(EMPTY) as (keyof RigData)[]).forEach((k) => {
      if (Array.isArray(parsed[k])) (out as unknown as Record<string, unknown>)[k] = parsed[k];
    });
    return out;
  } catch {
    return null;
  }
}

export function saveLocal(d: RigData) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(d));
  } catch {
    /* storage full or blocked – data stays in memory for this session */
  }
}

export function clearLocal() {
  try {
    localStorage.removeItem(LOCAL_KEY);
  } catch {
    /* ignore */
  }
}

/** All rows of a dataset as upsert ops – used to migrate local data into a cloud account. */
export function allAsOps(d: RigData): Op[] {
  return TABLES.flatMap((t) => (d[t] as object[]).map((row) => ({ kind: 'upsert' as const, table: t, row })));
}
