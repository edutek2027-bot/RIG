import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { Button, Card, Input, PageHeader, SectionTitle } from '../components/ui';
import { Icon } from '../components/Icon';
import { useTheme, type Theme } from '../theme';
import { backupJson, entriesCsv, journalMarkdown, sourcesCsv } from '../lib/export';
import { download, cx, today } from '../lib/util';
import { isCloudConfigured, supabase } from '../data/backend';
import type { RigData } from '../types';

export function Settings() {
  const store = useStore();
  const ui = useUI();
  const { theme, setTheme } = useTheme();
  const [newCat, setNewCat] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const d = store.data;

  const importFile = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      const data: RigData = json.data ?? json;
      if (!Array.isArray(data.sources) || !Array.isArray(data.entries)) throw new Error('not a RIG backup');
      store.importData(data);
      ui.toast(`Imported ${data.sources.length} sources and ${data.entries.length} entries`);
    } catch {
      ui.toast('This file is not a valid RIG backup');
    }
  };

  return (
    <div>
      <PageHeader title="Settings" />

      <SectionTitle>Account & storage</SectionTitle>
      <Card>
        {store.mode === 'cloud' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Icon name="cloud" className="w-5 h-5 text-sage-600" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">Synced account</p>
                <p className="truncate text-sm text-ink-500">{store.session?.user.email}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => store.signOut()}>
                Sign out
              </Button>
            </div>
            <Button
              size="sm"
              variant="ghost"
              icon="upload"
              onClick={async () => {
                try {
                  const n = await store.uploadLocalToCloud();
                  ui.toast(n ? `Uploaded ${n} items from this device` : 'No local data on this device');
                } catch (e) {
                  ui.toast('Upload failed: ' + (e instanceof Error ? e.message : String(e)));
                }
              }}
            >
              Upload data stored on this device to my account
            </Button>
          </div>
        ) : (
          <div className="flex gap-3">
            <Icon name="user" className="mt-0.5 w-5 h-5 shrink-0 text-sage-600" />
            <div className="text-sm">
              <p className="font-medium text-ink-900 dark:text-ink-50">Stored on this device</p>
              <p className="mt-1 text-ink-500 dark:text-ink-400">
                Your library lives privately in this browser. Export a backup regularly, or
                {isCloudConfigured ? (
                  <>
                    {' '}
                    <Link to="/login" className="font-medium text-sage-700 underline dark:text-sage-300">
                      sign in
                    </Link>{' '}
                    to sync between devices.
                  </>
                ) : (
                  ' connect a Supabase project to sync between devices (see README).'
                )}
              </p>
            </div>
          </div>
        )}
      </Card>

      <SectionTitle>Appearance</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {(['system', 'light', 'dark'] as Theme[]).map((t) => (
          <button
            key={t}
            onClick={() => setTheme(t)}
            className={cx(
              'flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-sm capitalize transition',
              theme === t ? 'border-sage-600 bg-sage-50 text-sage-800 dark:border-sage-400 dark:bg-sage-900/40 dark:text-sage-200' : 'border-ink-200 dark:border-ink-800',
            )}
          >
            <Icon name={t === 'dark' ? 'moon' : t === 'light' ? 'sun' : 'settings'} />
            {t}
          </button>
        ))}
      </div>

      <SectionTitle>Categories</SectionTitle>
      <Card className="!p-2">
        <ul>
          {d.categories.map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-xl px-2 py-1.5">
              {editing === c.id ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (editName.trim()) store.renameCategory(c.id, editName);
                    setEditing(null);
                  }}
                >
                  <Input value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus className="py-1.5" />
                  <Button size="sm" type="submit">
                    Save
                  </Button>
                </form>
              ) : (
                <>
                  <span className="flex-1">{c.name}</span>
                  <span className="text-xs text-ink-400">{d.sources.filter((s) => s.category_id === c.id).length || ''}</span>
                  <button
                    onClick={() => {
                      setEditing(c.id);
                      setEditName(c.name);
                    }}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800"
                    aria-label={`Rename ${c.name}`}
                  >
                    <Icon name="edit" className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => ui.confirm(`Delete the category “${c.name}”? Sources keep existing without a category.`, () => store.deleteCategory(c.id))}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800"
                    aria-label={`Delete ${c.name}`}
                  >
                    <Icon name="trash" className="w-4 h-4" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex gap-2 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCat.trim()) return;
            store.addCategory(newCat);
            setNewCat('');
          }}
        >
          <Input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category" className="py-2" />
          <Button type="submit" size="sm" disabled={!newCat.trim()}>
            Add
          </Button>
        </form>
      </Card>

      <SectionTitle>Export your data</SectionTitle>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" icon="download" onClick={() => download(`rig-journal-${today()}.md`, journalMarkdown(d), 'text/markdown')}>
          Knowledge journal (Markdown)
        </Button>
        <Link to="/print" className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink-100 px-4 py-2.5 text-[15px] font-medium text-ink-800 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-100">
          <Icon name="download" className="w-[18px] h-[18px]" /> Knowledge journal (PDF)
        </Link>
        <Button variant="secondary" icon="download" onClick={() => download(`rig-sources-${today()}.csv`, sourcesCsv(d), 'text/csv')}>
          Sources (CSV)
        </Button>
        <Button variant="secondary" icon="download" onClick={() => download(`rig-thoughts-${today()}.csv`, entriesCsv(d), 'text/csv')}>
          Thoughts & quotes (CSV)
        </Button>
        <Button variant="secondary" icon="download" onClick={() => download(`rig-backup-${today()}.json`, backupJson(d), 'application/json')}>
          Full backup (JSON)
        </Button>
        <Button variant="secondary" icon="upload" onClick={() => fileRef.current?.click()}>
          Import backup (JSON)
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importFile(f);
            e.target.value = '';
          }}
        />
      </div>

      <SectionTitle>Privacy</SectionTitle>
      <Card className="space-y-3 text-sm text-ink-600 dark:text-ink-300">
        <p>
          RIG stores references, links, your own notes and short quotes – never full article or book texts. Link quick-capture reads only a page’s title, author and date (directly or via the
          microlink.io metadata service).
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="danger"
            size="sm"
            icon="trash"
            onClick={() =>
              ui.confirm('All sources, thoughts, summaries and collections will be deleted permanently. Export a backup first if you want to keep them.', async () => {
                try {
                  await store.deleteAllData();
                  ui.toast('All data deleted');
                } catch (e) {
                  ui.toast('Deletion failed: ' + (e instanceof Error ? e.message : String(e)));
                }
              }, 'Delete everything')
            }
          >
            Delete all my data
          </Button>
          {store.mode === 'cloud' && (
            <Button
              variant="danger"
              size="sm"
              icon="user"
              onClick={() =>
                ui.confirm('Your account and all of its data will be deleted permanently.', async () => {
                  try {
                    await store.deleteAllData();
                    const { error } = await supabase!.rpc('delete_my_account');
                    if (error) throw error;
                    await store.signOut();
                  } catch (e) {
                    ui.toast('Deletion failed: ' + (e instanceof Error ? e.message : String(e)));
                  }
                }, 'Delete account')
              }
            >
              Delete my account
            </Button>
          )}
        </div>
      </Card>

      <p className="mt-10 text-center text-xs text-ink-400">
        RIG – Read · Inspire · Grow · v0.1
        <br />
        No pressure. Just curiosity, reflection and growth.
      </p>
    </div>
  );
}
