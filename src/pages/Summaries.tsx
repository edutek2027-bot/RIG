import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { Button, Empty, IconButton, Input, PageHeader, SectionTitle, Select } from '../components/ui';
import { Icon } from '../components/Icon';
import { kindLabel, sectionLabel } from '../sourceTypes';
import type { Summary } from '../types';
import { uid } from '../lib/util';
import { useT } from '../i18n';

export function SummaryEditor() {
  const { id } = useParams();
  const store = useStore();
  const ui = useUI();
  const t = useT();
  const navigate = useNavigate();
  const original = store.data.summaries.find((x) => x.id === id);
  const [draft, setDraft] = useState<Summary | undefined>(original);
  const [notesOpen, setNotesOpen] = useState(false);
  const [newSection, setNewSection] = useState('');
  const dirty = useRef(false);

  useEffect(() => {
    if (original && (!draft || draft.id !== original.id)) setDraft(original);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [original?.id]);

  // Debounced autosave
  useEffect(() => {
    if (!draft || !dirty.current) return;
    const timer = window.setTimeout(() => {
      store.saveSummary(draft);
      dirty.current = false;
    }, 600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  // Flush pending edits when leaving the page
  const latest = useRef(draft);
  latest.current = draft;
  useEffect(
    () => () => {
      if (dirty.current && latest.current) store.saveSummary(latest.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  if (!original || !draft) return <Empty icon="summaries" title={t('sum.notFound')} action={<Button onClick={() => navigate('/search?scope=summaries')}>{t('c.back')}</Button>} />;

  const src = store.data.sources.find((x) => x.id === draft.source_id);
  const notes = src ? store.entriesForSource(src.id) : [];
  const update = (patch: Partial<Summary>) => {
    dirty.current = true;
    setDraft((d) => (d ? { ...d, ...patch } : d));
  };
  const setSection = (key: string, text: string) => update({ sections: draft.sections.map((s) => (s.key === key ? { ...s, text } : s)) });

  return (
    <div>
      <button onClick={() => navigate(-1)} className="-ml-2 mb-4 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-900">
        <Icon name="back" className="w-4 h-4" /> {t('c.back')}
      </button>
      <PageHeader
        title={src?.title ?? t('src.summary')}
        subtitle={t('sum.subtitle')}
        actions={
          <IconButton
            icon="trash"
            label={t('c.delete')}
            onClick={() =>
              ui.confirm(t('sum.deleteConfirm'), () => {
                dirty.current = false;
                store.deleteSummary(draft.id);
                navigate(src ? `/library/${src.id}` : '/search?scope=summaries');
              })
            }
          />
        }
      />

      <div className="mb-6 grid grid-cols-[1fr_auto] gap-2">
        <Input value={draft.title} onChange={(e) => update({ title: e.target.value })} placeholder={draft.scope === 'chapter' ? t('sum.chapterPh') : t('sum.titlePh')} />
        <Select value={draft.scope} onChange={(e) => update({ scope: e.target.value as Summary['scope'] })} className="!w-auto">
          <option value="whole">{t('sum.whole')}</option>
          <option value="chapter">{t('sum.chapter')}</option>
        </Select>
      </div>

      {notes.length > 0 && (
        <div className="mb-6 rounded-2xl bg-sage-50 p-3 dark:bg-sage-900/30">
          <button onClick={() => setNotesOpen((o) => !o)} className="flex w-full items-center justify-between text-sm font-medium text-sage-800 dark:text-sage-200">
            <span>{t('sum.yourNotes', { n: notes.length })}</span>
            <Icon name="chevron" className={`w-4 h-4 transition ${notesOpen ? 'rotate-90' : ''}`} />
          </button>
          {notesOpen && (
            <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto text-sm">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-white p-2.5 dark:bg-ink-900">
                  <span className="text-xs uppercase tracking-wide text-ink-400">
                    {kindLabel(t, n.kind)}
                    {n.location ? ` · ${n.location}` : ''}
                  </span>
                  <p className={n.kind === 'quote' ? 'font-serif italic' : ''}>{n.text}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="space-y-6">
        {draft.sections.map((sec) => (
          <div key={sec.key}>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor={`sec-${sec.key}`} className="font-serif text-lg font-semibold">
                {sectionLabel(t, draft.template, sec)}
              </label>
              <button
                onClick={() => update({ sections: draft.sections.filter((s) => s.key !== sec.key) })}
                className="rounded-lg p-1 text-ink-300 hover:bg-ink-100 hover:text-ink-500 dark:hover:bg-ink-800"
                aria-label={t('c.delete')}
              >
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>
            <textarea
              id={`sec-${sec.key}`}
              value={sec.text}
              onChange={(e) => setSection(sec.key, e.target.value)}
              rows={Math.max(3, Math.min(16, sec.text.split('\n').length + 1))}
              placeholder="…"
              className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-3 text-[16px] leading-relaxed outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 dark:border-ink-700 dark:bg-ink-900"
            />
          </div>
        ))}
      </div>

      <SectionTitle>{t('sum.addSection')}</SectionTitle>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newSection.trim()) return;
          update({ sections: [...draft.sections, { key: uid(), label: newSection.trim(), text: '' }] });
          setNewSection('');
        }}
      >
        <Input value={newSection} onChange={(e) => setNewSection(e.target.value)} placeholder={t('sum.addSectionPh')} />
        <Button type="submit" variant="secondary" disabled={!newSection.trim()}>
          {t('c.add')}
        </Button>
      </form>
    </div>
  );
}
