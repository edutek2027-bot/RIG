import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { EntryCard, SourceRow } from '../components/Cards';
import { Button, Empty, Field, IconButton, Input, PageHeader, SectionTitle, Textarea } from '../components/ui';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { ENTRY_ICONS, typeConfig } from '../sourceTypes';
import { useT } from '../i18n';

/** Collections live inside the library: one topic or project, its sources and notes together. */
export function Collections() {
  const { data } = useStore();
  const t = useT();
  const [creating, setCreating] = useState(false);
  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <p className="text-sm text-ink-500 dark:text-ink-400">{t('colls.explain')}</p>
        {data.collections.length > 0 && (
          <Button size="sm" icon="plus" onClick={() => setCreating(true)}>
            {t('c.new')}
          </Button>
        )}
      </div>
      {data.collections.length === 0 ? (
        <Empty icon="collections" title={t('colls.empty')} text={t('colls.emptyText')} action={<Button icon="plus" onClick={() => setCreating(true)}>{t('colls.create')}</Button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.collections.map((c) => {
            const items = data.collection_items.filter((x) => x.collection_id === c.id);
            const srcs = items.filter((x) => x.source_id).length;
            const ents = items.filter((x) => x.entry_id).length;
            return (
              <Link key={c.id} to={`/collections/${c.id}`} className="rounded-2xl bg-white p-4 ring-1 ring-ink-200/60 transition hover:ring-ink-300 dark:bg-ink-900 dark:ring-ink-800">
                <p className="font-serif text-lg font-semibold">{c.title}</p>
                {c.description && <p className="mt-1 line-clamp-2 text-sm text-ink-500 dark:text-ink-400">{c.description}</p>}
                <p className="mt-3 text-xs text-ink-400">
                  {t('colls.countS', { n: srcs })} · {t('colls.countN', { n: ents })}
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
  const t = useT();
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
    <Sheet open={open} onClose={onClose} title={c ? t('colls.edit') : t('colls.new')}>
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
        <Field label={`${t('sf.title')} *`}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder={t('colls.titlePh')} />
        </Field>
        <Field label={t('colls.description')}>
          <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Button type="submit" className="w-full" disabled={!title.trim()}>
          {t('c.save')}
        </Button>
      </form>
    </Sheet>
  );
}

export function CollectionDetail() {
  const { id } = useParams();
  const store = useStore();
  const ui = useUI();
  const t = useT();
  const navigate = useNavigate();
  const c = store.data.collections.find((x) => x.id === id);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(c?.synthesis_note ?? '');
  const [adding, setAdding] = useState<'' | 'source' | 'entry'>('');
  const timer = useRef<number>();

  useEffect(() => {
    setNote(c?.synthesis_note ?? '');
  }, [c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) return <Empty icon="collections" title={t('colls.notFound')} action={<Button onClick={() => navigate('/library?tab=collections')}>{t('c.back')}</Button>} />;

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
      <button onClick={() => navigate('/library?tab=collections')} className="-ml-2 mb-4 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-900">
        <Icon name="back" className="w-4 h-4" /> {t('nav.collections')}
      </button>
      <PageHeader
        title={c.title}
        subtitle={c.description}
        actions={
          <>
            <IconButton icon="edit" label={t('c.edit')} onClick={() => setEditing(true)} />
            <IconButton
              icon="trash"
              label={t('c.delete')}
              onClick={() =>
                ui.confirm(t('colls.deleteConfirm'), () => {
                  store.deleteCollection(c.id);
                  navigate('/library?tab=collections');
                })
              }
            />
          </>
        }
      />

      <SectionTitle action={<Button size="sm" variant="ghost" icon="plus" onClick={() => setAdding('source')}>{t('c.add')}</Button>}>
        {t('colls.sources')} ({sources.length})
      </SectionTitle>
      {sources.length === 0 ? (
        <p className="text-sm text-ink-400">{t('colls.none')}</p>
      ) : (
        <div className="space-y-2">
          {sources.map(({ it, s }) => (
            <div key={it.id} className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <SourceRow source={s!} />
              </div>
              <IconButton icon="close" label={t('colls.remove')} onClick={() => store.removeFromCollection(it.id)} />
            </div>
          ))}
        </div>
      )}

      <SectionTitle action={<Button size="sm" variant="ghost" icon="plus" onClick={() => setAdding('entry')}>{t('c.add')}</Button>}>
        {t('colls.notes')} ({entries.length})
      </SectionTitle>
      {entries.length === 0 ? (
        <p className="text-sm text-ink-400">{t('colls.none')}</p>
      ) : (
        <div className="space-y-3">
          {entries.map(({ it, e }) => (
            <div key={it.id} className="relative">
              <EntryCard entry={e!} compact />
              <button onClick={() => store.removeFromCollection(it.id)} className="absolute right-2 top-2 rounded-lg bg-white/80 p-1 text-ink-400 dark:bg-ink-900/80" aria-label={t('colls.remove')}>
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <SectionTitle>{t('colls.synthesis')}</SectionTitle>
      <textarea
        value={note}
        onChange={(e) => saveNote(e.target.value)}
        rows={Math.max(5, note.split('\n').length + 1)}
        placeholder={t('colls.synthesisPh')}
        className="w-full rounded-2xl border border-ink-200 bg-white px-4 py-3 font-serif text-[17px] leading-relaxed outline-none focus:border-sage-500 dark:border-ink-700 dark:bg-ink-900"
      />

      <CollectionSheet open={editing} onClose={() => setEditing(false)} id={c.id} />
      <Sheet open={!!adding} onClose={() => setAdding('')} title={adding === 'source' ? t('colls.addSources') : t('colls.addNotes')}>
        <div className="space-y-1 pb-2">
          {adding === 'source' &&
            (store.data.sources.length === 0 ? (
              <p className="text-sm text-ink-400">{t('lib.empty')}</p>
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
              <p className="text-sm text-ink-400">{t('notes.empty')}</p>
            ) : (
              store.data.entries.map((e) => {
                const inIt = items.find((x) => x.entry_id === e.id);
                return (
                  <button
                    key={e.id}
                    onClick={() => (inIt ? store.removeFromCollection(inIt.id) : store.addToCollection(c.id, { entry_id: e.id }))}
                    className="flex w-full items-start gap-2 rounded-xl p-2.5 text-left hover:bg-ink-100 dark:hover:bg-ink-800"
                  >
                    <Icon name={ENTRY_ICONS[e.kind]} className="mt-0.5 w-4 h-4 shrink-0 text-ink-400" />
                    <span className="line-clamp-2 min-w-0 flex-1 text-sm">{e.text}</span>
                    {inIt && <Icon name="check" className="w-4 h-4 shrink-0 text-sage-600" />}
                  </button>
                );
              })
            ))}
          <Button className="mt-2 w-full" variant="secondary" onClick={() => setAdding('')}>
            {t('c.done')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
