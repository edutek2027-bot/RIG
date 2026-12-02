import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { Button, Empty, IconButton, Input, PageHeader, SectionTitle, Select, TypeIcon } from '../components/ui';
import { Icon } from '../components/Icon';
import { SUMMARY_TEMPLATES, entryKind, typeConfig } from '../sourceTypes';
import type { Summary } from '../types';
import { relDate, uid } from '../lib/util';

export function Summaries() {
  const { data, saveSummary } = useStore();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [picker, setPicker] = useState(false);

  const list = useMemo(() => {
    const needle = q.toLowerCase();
    return [...data.summaries]
      .map((s) => ({ s, src: data.sources.find((x) => x.id === s.source_id) }))
      .filter(({ s, src }) => !needle || `${src?.title} ${s.title} ${s.sections.map((x) => x.text).join(' ')}`.toLowerCase().includes(needle))
      .sort((a, b) => b.s.updated_at.localeCompare(a.s.updated_at));
  }, [data.summaries, data.sources, q]);

  const start = (sourceId: string) => {
    const src = data.sources.find((x) => x.id === sourceId);
    if (!src) return;
    const tpl = typeConfig(src.type).summaryTemplate;
    const sum = saveSummary({ source_id: src.id, template: tpl, sections: SUMMARY_TEMPLATES[tpl].sections.map((x) => ({ ...x, text: '' })) });
    navigate(`/summaries/${sum.id}`);
  };

  return (
    <div>
      <PageHeader
        title="My Summaries"
        subtitle="What you take away – for every kind of source"
        actions={data.sources.length > 0 ? <Button size="sm" icon="plus" onClick={() => setPicker((p) => !p)}>New</Button> : undefined}
      />

      {picker && (
        <div className="mb-4 rounded-2xl bg-white p-3 ring-1 ring-ink-200/70 dark:bg-ink-900 dark:ring-ink-800">
          <p className="mb-2 text-sm text-ink-500">Which source do you want to summarise?</p>
          <Select defaultValue="" onChange={(e) => e.target.value && start(e.target.value)}>
            <option value="">Choose a source…</option>
            {data.sources.map((s) => (
              <option key={s.id} value={s.id}>
                {typeConfig(s.type).short}: {s.title}
              </option>
            ))}
          </Select>
        </div>
      )}

      {data.summaries.length > 3 && (
        <div className="relative mb-4">
          <Icon name="search" className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search summaries…" className="pl-9" type="search" />
        </div>
      )}

      {data.summaries.length === 0 ? (
        <Empty
          icon="summaries"
          title="No summaries yet"
          text="Open any source and start a summary. RIG offers a fitting template – a book, a study, a newspaper article or a religious text – and every section is optional."
          action={data.sources.length ? <Button icon="plus" onClick={() => setPicker(true)}>Start a summary</Button> : undefined}
        />
      ) : (
        <div className="space-y-2">
          {list.map(({ s, src }) => {
            const filled = s.sections.filter((x) => x.text.trim());
            return (
              <Link key={s.id} to={`/summaries/${s.id}`} className="flex gap-3 rounded-2xl border border-ink-200/70 bg-white p-4 dark:border-ink-800 dark:bg-ink-900">
                {src && <TypeIcon type={src.type} />}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {src?.title ?? 'Unknown source'}
                    {s.title ? <span className="text-ink-500"> – {s.title}</span> : null}
                  </p>
                  <p className="text-xs text-ink-500">
                    {filled.length}/{s.sections.length} sections · {relDate(s.updated_at)}
                  </p>
                  {filled[0] && <p className="mt-1 line-clamp-2 text-sm text-ink-600 dark:text-ink-300">{filled[0].text}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SummaryEditor() {
  const { id } = useParams();
  const store = useStore();
  const ui = useUI();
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
    const t = window.setTimeout(() => {
      store.saveSummary(draft);
      dirty.current = false;
    }, 600);
    return () => window.clearTimeout(t);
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

  if (!original || !draft) return <Empty icon="summaries" title="Summary not found" action={<Button onClick={() => navigate('/summaries')}>Back</Button>} />;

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
        <Icon name="back" className="w-4 h-4" /> Back
      </button>
      <PageHeader
        title={src?.title ?? 'Summary'}
        subtitle={`${SUMMARY_TEMPLATES[draft.template]?.label ?? 'Free'} template · all sections optional · saved automatically`}
        actions={
          <IconButton
            icon="trash"
            label="Delete summary"
            onClick={() =>
              ui.confirm('Delete this summary?', () => {
                dirty.current = false;
                store.deleteSummary(draft.id);
                navigate(src ? `/library/${src.id}` : '/summaries');
              })
            }
          />
        }
      />

      <div className="mb-6 grid grid-cols-[1fr_auto] gap-2">
        <Input value={draft.title} onChange={(e) => update({ title: e.target.value })} placeholder={draft.scope === 'chapter' ? 'Chapter name / number' : 'Optional title'} />
        <Select value={draft.scope} onChange={(e) => update({ scope: e.target.value as Summary['scope'] })} className="!w-auto">
          <option value="whole">Whole source</option>
          <option value="chapter">Chapter</option>
        </Select>
      </div>

      {notes.length > 0 && (
        <div className="mb-6 rounded-2xl bg-sage-50 p-3 dark:bg-sage-900/30">
          <button onClick={() => setNotesOpen((o) => !o)} className="flex w-full items-center justify-between text-sm font-medium text-sage-800 dark:text-sage-200">
            <span>Your notes on this source ({notes.length})</span>
            <Icon name="chevron" className={`w-4 h-4 transition ${notesOpen ? 'rotate-90' : ''}`} />
          </button>
          {notesOpen && (
            <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto text-sm">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-white p-2.5 dark:bg-ink-900">
                  <span className="text-xs uppercase tracking-wide text-ink-400">
                    {entryKind(n.kind).label}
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
                {sec.label}
              </label>
              <button
                onClick={() => update({ sections: draft.sections.filter((s) => s.key !== sec.key) })}
                className="rounded-lg p-1 text-ink-300 hover:bg-ink-100 hover:text-ink-500 dark:hover:bg-ink-800"
                aria-label={`Remove section ${sec.label}`}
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

      <SectionTitle>Add a section</SectionTitle>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newSection.trim()) return;
          update({ sections: [...draft.sections, { key: uid(), label: newSection.trim(), text: '' }] });
          setNewSection('');
        }}
      >
        <Input value={newSection} onChange={(e) => setNewSection(e.target.value)} placeholder="e.g. Open questions" />
        <Button type="submit" variant="secondary" disabled={!newSection.trim()}>
          Add
        </Button>
      </form>
    </div>
  );
}
