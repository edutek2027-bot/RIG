import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { EntryCard, SourceRow } from '../components/Cards';
import { Button, Empty, Field, IconButton, Input, PageHeader, SectionTitle, Textarea } from '../components/ui';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { entryKind, typeConfig } from '../sourceTypes';

export function Collections() {
  const { data } = useStore();
  const [creating, setCreating] = useState(false);
  return (
    <div>
      <PageHeader title="My Collections" subtitle="Bring sources and thoughts together around a topic" actions={<Button size="sm" icon="plus" onClick={() => setCreating(true)}>New</Button>} />
      {data.collections.length === 0 ? (
        <Empty
          icon="collections"
          title="No collections yet"
          text="For example “Reading motivation”: one textbook, two studies and three newspaper articles – plus your own synthesis."
          action={<Button icon="plus" onClick={() => setCreating(true)}>Create a collection</Button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.collections.map((c) => {
            const items = data.collection_items.filter((x) => x.collection_id === c.id);
            const srcs = items.filter((x) => x.source_id).length;
            const ents = items.filter((x) => x.entry_id).length;
            return (
              <Link key={c.id} to={`/collections/${c.id}`} className="rounded-2xl border border-ink-200/70 bg-white p-4 transition hover:border-ink-300 dark:border-ink-800 dark:bg-ink-900">
                <p className="font-serif text-lg font-semibold">{c.title}</p>
                {c.description && <p className="mt-1 line-clamp-2 text-sm text-ink-500 dark:text-ink-400">{c.description}</p>}
                <p className="mt-3 text-xs text-ink-400">
                  {srcs} {srcs === 1 ? 'source' : 'sources'} · {ents} {ents === 1 ? 'entry' : 'entries'}
                  {c.synthesis_note ? ' · synthesis ✓' : ''}
                </p>
              </Link>
            );
          })}
        </div>
      )}
      <CollectionSheet open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

function CollectionSheet({ open, onClose, id }: { open: boolean; onClose: () => void; id?: string }) {
  const store = useStore();
  const navigate = useNavigate();
  const c = id ? store.data.collections.find((x) => x.id === id) : undefined;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  useEffect(() => {
    if (open) {
      setTitle(c?.title ?? '');
      setDescription(c?.description ?? '');
    }
  }, [open, c?.title, c?.description]);
  return (
    <Sheet open={open} onClose={onClose} title={c ? 'Edit collection' : 'New collection'}>
      <form
        className="space-y-4 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const saved = store.saveCollection({ ...(c ?? {}), title: title.trim(), description: description.trim() });
          onClose();
          if (!c) navigate(`/collections/${saved.id}`);
        }}
      >
        <Field label="Title *">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="e.g. Reading motivation" />
        </Field>
        <Field label="Short description">
          <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Button type="submit" className="w-full" disabled={!title.trim()}>
          Save
        </Button>
      </form>
    </Sheet>
  );
}

export function CollectionDetail() {
  const { id } = useParams();
  const store = useStore();
  const ui = useUI();
  const navigate = useNavigate();
  const c = store.data.collections.find((x) => x.id === id);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(c?.synthesis_note ?? '');
  const [adding, setAdding] = useState<'' | 'source' | 'entry'>('');
  const timer = useRef<number>();

  useEffect(() => {
    setNote(c?.synthesis_note ?? '');
  }, [c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) return <Empty icon="collections" title="Collection not found" action={<Button onClick={() => navigate('/collections')}>Back</Button>} />;

  const items = store.data.collection_items.filter((x) => x.collection_id === c.id);
  const sources = items.map((it) => ({ it, s: store.data.sources.find((x) => x.id === it.source_id) })).filter((x) => x.s);
  const entries = items.map((it) => ({ it, e: store.data.entries.find((x) => x.id === it.entry_id) })).filter((x) => x.e);

  const saveNote = (v: string) => {
    setNote(v);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => store.saveCollection({ ...c, synthesis_note: v }), 600);
  };

  return (
    <div>
      <button onClick={() => navigate('/collections')} className="-ml-2 mb-4 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-900">
        <Icon name="back" className="w-4 h-4" /> Collections
      </button>
      <PageHeader
        title={c.title}
        subtitle={c.description}
        actions={
          <>
            <IconButton icon="edit" label="Edit" onClick={() => setEditing(true)} />
            <IconButton
              icon="trash"
              label="Delete"
              onClick={() =>
                ui.confirm('The collection is deleted. Its sources and thoughts stay in your library.', () => {
                  store.deleteCollection(c.id);
                  navigate('/collections');
                })
              }
            />
          </>
        }
      />

      <SectionTitle action={<Button size="sm" variant="ghost" icon="plus" onClick={() => setAdding('source')}>Add</Button>}>Sources ({sources.length})</SectionTitle>
      {sources.length === 0 ? (
        <p className="text-sm text-ink-400">No sources yet.</p>
      ) : (
        <div className="space-y-2">
          {sources.map(({ it, s }) => (
            <div key={it.id} className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <SourceRow source={s!} />
              </div>
              <IconButton icon="close" label="Remove from collection" onClick={() => store.removeFromCollection(it.id)} />
            </div>
          ))}
        </div>
      )}

      <SectionTitle action={<Button size="sm" variant="ghost" icon="plus" onClick={() => setAdding('entry')}>Add</Button>}>Thoughts & quotes ({entries.length})</SectionTitle>
      {entries.length === 0 ? (
        <p className="text-sm text-ink-400">No entries yet.</p>
      ) : (
        <div className="space-y-3">
          {entries.map(({ it, e }) => (
            <div key={it.id} className="relative">
              <EntryCard entry={e!} compact />
              <button onClick={() => store.removeFromCollection(it.id)} className="absolute right-2 top-2 rounded-lg bg-white/80 p-1 text-ink-400 dark:bg-ink-900/80" aria-label="Remove from collection">
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <SectionTitle>What I think about this topic</SectionTitle>
      <textarea
        value={note}
        onChange={(e) => saveNote(e.target.value)}
        rows={Math.max(5, note.split('\n').length + 1)}
        placeholder="Your synthesis – how do these sources and thoughts connect?"
        className="w-full rounded-2xl border border-ink-200 bg-white px-4 py-3 font-serif text-[17px] leading-relaxed outline-none focus:border-sage-500 dark:border-ink-700 dark:bg-ink-900"
      />

      <CollectionSheet open={editing} onClose={() => setEditing(false)} id={c.id} />
      <Sheet open={!!adding} onClose={() => setAdding('')} title={adding === 'source' ? 'Add sources' : 'Add thoughts & quotes'}>
        <div className="space-y-1 pb-2">
          {adding === 'source' &&
            (store.data.sources.length === 0 ? (
              <p className="text-sm text-ink-400">Your library is empty.</p>
            ) : (
              store.data.sources.map((s) => {
                const inIt = items.find((x) => x.source_id === s.id);
                return (
                  <button
                    key={s.id}
                    onClick={() => (inIt ? store.removeFromCollection(inIt.id) : store.addToCollection(c.id, { source_id: s.id }))}
                    className="flex w-full items-center gap-2 rounded-xl p-2.5 text-left hover:bg-ink-100 dark:hover:bg-ink-800"
                  >
                    <Icon name={typeConfig(s.type).icon} className="w-4 h-4 shrink-0 text-ink-400" />
                    <span className="min-w-0 flex-1 truncate">{s.title}</span>
                    {inIt && <Icon name="check" className="w-4 h-4 text-sage-600" />}
                  </button>
                );
              })
            ))}
          {adding === 'entry' &&
            (store.data.entries.length === 0 ? (
              <p className="text-sm text-ink-400">No thoughts yet.</p>
            ) : (
              store.data.entries.map((e) => {
                const inIt = items.find((x) => x.entry_id === e.id);
                return (
                  <button
                    key={e.id}
                    onClick={() => (inIt ? store.removeFromCollection(inIt.id) : store.addToCollection(c.id, { entry_id: e.id }))}
                    className="flex w-full items-start gap-2 rounded-xl p-2.5 text-left hover:bg-ink-100 dark:hover:bg-ink-800"
                  >
                    <Icon name={entryKind(e.kind).icon} className="mt-0.5 w-4 h-4 shrink-0 text-ink-400" />
                    <span className="line-clamp-2 min-w-0 flex-1 text-sm">{e.text}</span>
                    {inIt && <Icon name="check" className="w-4 h-4 shrink-0 text-sage-600" />}
                  </button>
                );
              })
            ))}
          <Button className="mt-2 w-full" variant="secondary" onClick={() => setAdding('')}>
            Done
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

