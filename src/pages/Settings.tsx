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
import { LANGS, useI18n } from '../i18n';
import { catLabel } from '../sourceTypes';

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid rounded-xl bg-ink-100 p-1 dark:bg-ink-900" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={cx('rounded-lg py-2 text-sm font-medium transition', value === o.id ? 'bg-white text-ink-900 shadow-sm dark:bg-ink-800 dark:text-ink-50' : 'text-ink-500')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Settings() {
  const store = useStore();
  const ui = useUI();
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const [newCat, setNewCat] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const d = store.data;
  const err = (e: unknown) => ui.toast(t('c.failed', { msg: e instanceof Error ? e.message : String(e) }));

  const importFile = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      const data: RigData = json.data ?? json;
      if (!Array.isArray(data.sources) || !Array.isArray(data.entries)) throw new Error('invalid');
      store.importData(data);
      ui.toast(t('set.imported', { s: data.sources.length, n: data.entries.length }));
    } catch {
      ui.toast(t('set.invalid'));
    }
  };

  return (
    <div>
      <PageHeader title={t('nav.settings')} />

      <SectionTitle>{t('set.language')}</SectionTitle>
      <Segmented value={lang} options={LANGS.map((l) => ({ id: l.id, label: l.label }))} onChange={setLang} />

      <SectionTitle>{t('set.appearance')}</SectionTitle>
      <Segmented<Theme>
        value={theme}
        options={[
          { id: 'system', label: t('set.system') },
          { id: 'light', label: t('set.light') },
          { id: 'dark', label: t('set.dark') },
        ]}
        onChange={setTheme}
      />

      <SectionTitle>{t('set.account')}</SectionTitle>
      <Card>
        {store.mode === 'cloud' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Icon name="cloud" className="w-5 h-5 text-sage-600" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{t('set.synced')}</p>
                <p className="truncate text-sm text-ink-500">{store.session?.user.email}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => store.signOut()}>
                {t('set.signOut')}
              </Button>
            </div>
            <Button
              size="sm"
              variant="ghost"
              icon="upload"
              onClick={async () => {
                try {
                  const n = await store.uploadLocalToCloud();
                  ui.toast(n ? t('set.uploaded', { n }) : t('set.noLocal'));
                } catch (e) {
                  err(e);
                }
              }}
            >
              {t('set.upload')}
            </Button>
          </div>
        ) : (
          <div className="flex gap-3 text-sm">
            <Icon name="user" className="mt-0.5 w-5 h-5 shrink-0 text-sage-600" />
            <div>
              <p className="font-medium text-ink-900 dark:text-ink-50">{t('set.onDevice')}</p>
              <p className="mt-1 text-ink-500 dark:text-ink-400">
                {t('set.onDeviceText')}{' '}
                {isCloudConfigured && (
                  <Link to="/login" className="font-medium text-sage-700 underline dark:text-sage-300">
                    {t('set.signInSync')}
                  </Link>
                )}
              </p>
            </div>
          </div>
        )}
      </Card>

      <SectionTitle>{t('set.categories')}</SectionTitle>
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
                    {t('c.save')}
                  </Button>
                </form>
              ) : (
                <>
                  <span className="flex-1">{catLabel(t, c.name)}</span>
                  <span className="text-xs text-ink-400">{d.sources.filter((s) => s.category_id === c.id).length || ''}</span>
                  <button
                    onClick={() => {
                      setEditing(c.id);
                      setEditName(catLabel(t, c.name));
                    }}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800"
                    aria-label={t('c.edit')}
                  >
                    <Icon name="edit" className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => ui.confirm(t('set.deleteCat', { name: catLabel(t, c.name) }), () => store.deleteCategory(c.id))}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800"
                    aria-label={t('c.delete')}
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
          <Input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder={t('set.newCat')} className="py-2" />
          <Button type="submit" size="sm" disabled={!newCat.trim()}>
            {t('c.add')}
          </Button>
        </form>
      </Card>

      <SectionTitle>{t('set.export')}</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" onClick={() => download(`rig-journal-${today()}.md`, journalMarkdown(d, t), 'text/markdown')}>
          {t('set.journalMd')}
        </Button>
        <Link to="/print" className="inline-flex items-center justify-center rounded-xl bg-ink-100 px-3 py-1.5 text-sm font-medium text-ink-800 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-100">
          {t('set.journalPdf')}
        </Link>
        <Button variant="secondary" size="sm" onClick={() => download(`rig-sources-${today()}.csv`, sourcesCsv(d, t), 'text/csv')}>
          {t('set.sourcesCsv')}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => download(`rig-notes-${today()}.csv`, entriesCsv(d, t), 'text/csv')}>
          {t('set.notesCsv')}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => download(`rig-backup-${today()}.json`, backupJson(d), 'application/json')}>
          {t('set.backup')}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
          {t('set.import')}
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

      <SectionTitle>{t('set.privacy')}</SectionTitle>
      <p className="text-sm text-ink-500 dark:text-ink-400">{t('set.privacyText')}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="danger"
          size="sm"
          icon="trash"
          onClick={() =>
            ui.confirm(
              t('set.deleteAllConfirm'),
              async () => {
                try {
                  await store.deleteAllData();
                  ui.toast(t('set.deleted'));
                } catch (e) {
                  err(e);
                }
              },
              t('set.deleteEverything'),
            )
          }
        >
          {t('set.deleteAll')}
        </Button>
        {store.mode === 'cloud' && (
          <Button
            variant="danger"
            size="sm"
            icon="user"
            onClick={() =>
              ui.confirm(
                t('set.deleteAccountConfirm'),
                async () => {
                  try {
                    await store.deleteAllData();
                    const { error } = await supabase!.rpc('delete_my_account');
                    if (error) throw error;
                    await store.signOut();
                  } catch (e) {
                    err(e);
                  }
                },
                t('set.deleteAccount'),
              )
            }
          >
            {t('set.deleteAccount')}
          </Button>
        )}
      </div>

      <p className="mt-12 text-center text-xs text-ink-400">
        RIG – Read · Inspire · Grow · v0.2
        <br />
        {t('app.tagline2')}
      </p>
    </div>
  );
}
