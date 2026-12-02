import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Entry, EntryKind, Source } from '../types';
import { Sheet } from './Sheet';
import { SourceForm } from './SourceForm';
import { EntryForm } from './EntryForm';
import { Icon, type IconName } from './Icon';
import { Button } from './ui';
import { useStore } from '../data/store';
import { useT } from '../i18n';

type Overlay =
  | { kind: 'none' }
  | { kind: 'quick' }
  | { kind: 'source'; initial?: Partial<Source> }
  | { kind: 'entry'; initial?: Partial<Entry>; sourceIds?: string[] }
  | { kind: 'confirm'; text: string; action?: string; onYes: () => void }
  | { kind: 'collect'; target: { source_id?: string; entry_id?: string } };

interface UI {
  quickAdd: () => void;
  editSource: (initial?: Partial<Source>) => void;
  editEntry: (initial?: Partial<Entry> & { kind?: EntryKind }, sourceIds?: string[]) => void;
  confirm: (text: string, onYes: () => void, action?: string) => void;
  addToCollection: (target: { source_id?: string; entry_id?: string }) => void;
  toast: (msg: string) => void;
}

const Ctx = createContext<UI | null>(null);
export const useUI = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('UIProvider missing');
  return c;
};

export function UIProvider({ children }: { children: ReactNode }) {
  const [o, setO] = useState<Overlay>({ kind: 'none' });
  const [toastMsg, setToast] = useState<string | null>(null);
  const navigate = useNavigate();
  const t = useT();
  const close = useCallback(() => setO({ kind: 'none' }), []);
  const toast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((m) => (m === msg ? null : m)), 2200);
  }, []);

  const ui: UI = {
    quickAdd: () => setO({ kind: 'quick' }),
    editSource: (initial) => setO({ kind: 'source', initial }),
    editEntry: (initial, sourceIds) => setO({ kind: 'entry', initial, sourceIds }),
    confirm: (text, onYes, action) => setO({ kind: 'confirm', text, onYes, action }),
    addToCollection: (target) => setO({ kind: 'collect', target }),
    toast,
  };

  const entryTitle =
    o.kind === 'entry' ? (o.initial?.id ? t('nf.edit') : o.initial?.kind === 'quote' ? t('nf.newQuote') : t('nf.newNote')) : '';

  return (
    <Ctx.Provider value={ui}>
      {children}

      <Sheet open={o.kind === 'quick'} onClose={close} title={t('add.title')}>
        <div className="grid gap-2 pb-2">
          <QuickOption icon="book" title={t('add.source')} text={t('add.sourceText')} onClick={() => setO({ kind: 'source' })} />
          <QuickOption icon="summaries" title={t('add.note')} text={t('add.noteText')} onClick={() => setO({ kind: 'entry', initial: { kind: 'thought' } })} />
        </div>
      </Sheet>

      <Sheet open={o.kind === 'source'} onClose={close} title={o.kind === 'source' && o.initial?.id ? t('sf.editTitle') : t('sf.newTitle')}>
        {o.kind === 'source' && (
          <SourceForm
            initial={o.initial}
            onDone={(s) => {
              close();
              if (s && !o.initial?.id) {
                toast(t('add.sourceAdded'));
                navigate(`/library/${s.id}`);
              } else if (s) toast(t('c.saved'));
            }}
          />
        )}
      </Sheet>

      <Sheet open={o.kind === 'entry'} onClose={close} title={entryTitle}>
        {o.kind === 'entry' && (
          <EntryForm
            initial={o.initial}
            presetSourceIds={o.sourceIds}
            onDone={(e) => {
              close();
              if (e) toast(t('c.saved'));
            }}
          />
        )}
      </Sheet>

      <Sheet open={o.kind === 'confirm'} onClose={close} title={t('c.sure')}>
        {o.kind === 'confirm' && (
          <div className="space-y-4 pb-2">
            <p className="text-ink-600 dark:text-ink-300">{o.text}</p>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={close}>
                {t('c.cancel')}
              </Button>
              <Button
                className="flex-1 !bg-red-600 hover:!bg-red-700 !text-white"
                onClick={() => {
                  o.onYes();
                  close();
                }}
              >
                {o.action ?? t('c.delete')}
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet open={o.kind === 'collect'} onClose={close} title={t('col.addTo')}>
        {o.kind === 'collect' && <CollectionPicker target={o.target} onDone={close} toast={toast} />}
      </Sheet>

      {toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(140px+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 lg:bottom-8">
          <div className="animate-up rounded-full bg-ink-900 px-4 py-2 text-sm text-white shadow-lg dark:bg-ink-100 dark:text-ink-900">{toastMsg}</div>
        </div>
      )}
    </Ctx.Provider>
  );
}

function QuickOption({ icon, title, text, onClick }: { icon: IconName; title: string; text: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-ink-200/70 transition hover:ring-sage-400 dark:bg-ink-800 dark:ring-ink-700">
      <span className="rounded-xl bg-sage-50 p-2.5 text-sage-700 dark:bg-sage-900/50 dark:text-sage-200">
        <Icon name={icon} className="w-6 h-6" />
      </span>
      <span>
        <span className="block font-medium text-ink-900 dark:text-ink-50">{title}</span>
        <span className="block text-sm text-ink-500 dark:text-ink-400">{text}</span>
      </span>
    </button>
  );
}

function CollectionPicker({ target, onDone, toast }: { target: { source_id?: string; entry_id?: string }; onDone: () => void; toast: (m: string) => void }) {
  const store = useStore();
  const t = useT();
  const [title, setTitle] = useState('');
  const inIt = (cid: string) =>
    store.data.collection_items.find((x) => x.collection_id === cid && (target.source_id ? x.source_id === target.source_id : x.entry_id === target.entry_id));
  return (
    <div className="space-y-3 pb-2">
      {store.data.collections.map((c) => {
        const item = inIt(c.id);
        return (
          <button
            key={c.id}
            onClick={() => {
              if (item) store.removeFromCollection(item.id);
              else {
                store.addToCollection(c.id, target);
                toast(t('col.addedTo', { name: c.title }));
              }
            }}
            className="flex w-full items-center justify-between rounded-xl bg-white p-3 text-left ring-1 ring-ink-200/70 dark:bg-ink-800 dark:ring-ink-700"
          >
            <span className="font-medium">{c.title}</span>
            {item && <Icon name="check" className="w-5 h-5 text-sage-600" />}
          </button>
        );
      })}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const c = store.saveCollection({ title: title.trim() });
          store.addToCollection(c.id, target);
          toast(t('col.addedTo', { name: c.title }));
          setTitle('');
        }}
        className="flex gap-2"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('col.newPh')}
          className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-[16px] outline-none focus:border-sage-500 dark:border-ink-700 dark:bg-ink-900"
        />
        <Button type="submit" disabled={!title.trim()}>
          {t('c.create')}
        </Button>
      </form>
      <Button variant="secondary" className="w-full" onClick={onDone}>
        {t('c.done')}
      </Button>
    </div>
  );
}
