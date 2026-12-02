import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { Card, Empty, PageHeader, SectionTitle } from '../components/ui';
import { SOURCE_TYPES, catLabel, typeShort } from '../sourceTypes';
import { monthName } from '../lib/util';
import { useT } from '../i18n';

const MONTHS_BACK = 12;

export function Growth() {
  const { data } = useStore();
  const t = useT();
  const [hover, setHover] = useState<number | null>(null);

  const stats = useMemo(() => {
    const completed = data.sources.filter((s) => s.status === 'completed');
    const pages = data.sources
      .filter((s) => s.type === 'book')
      .reduce((sum, s) => sum + (s.status === 'completed' ? s.total_pages ?? s.current_page ?? 0 : s.current_page ?? 0), 0);
    const byType = SOURCE_TYPES.map((x) => ({ label: typeShort(t, x.id), n: data.sources.filter((s) => s.type === x.id).length })).filter((x) => x.n > 0);
    const byCat = [
      ...data.categories.map((c) => ({ label: catLabel(t, c.name), n: data.sources.filter((s) => s.category_id === c.id).length })),
      { label: t('gr.noCat'), n: data.sources.filter((s) => !s.category_id).length },
    ]
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n);

    const months: { key: string; finished: number; entries: number }[] = [];
    const d = new Date();
    for (let i = MONTHS_BACK - 1; i >= 0; i--) {
      const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
      const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        finished: completed.filter((s) => (s.finished_at || s.updated_at).startsWith(key)).length,
        entries: data.entries.filter((e) => e.created_at.startsWith(key)).length + data.summaries.filter((x) => x.created_at.startsWith(key)).length,
      });
    }
    return {
      completed: completed.length,
      reading: data.sources.filter((s) => s.status === 'reading').length,
      pages,
      notes: data.entries.filter((e) => e.kind !== 'quote').length,
      quotes: data.entries.filter((e) => e.kind === 'quote').length,
      summaries: data.summaries.length,
      byType,
      byCat,
      months,
    };
  }, [data, t]);

  if (data.sources.length === 0 && data.entries.length === 0) {
    return (
      <div>
        <PageHeader title={t('nav.growth')} />
        <Empty icon="growth" title={t('gr.empty')} text={t('gr.subtitle')} />
      </div>
    );
  }

  const max = Math.max(1, ...stats.months.map((m) => m.finished + m.entries));
  const hovered = hover != null ? stats.months[hover] : null;

  return (
    <div>
      <PageHeader title={t('nav.growth')} subtitle={t('gr.subtitle')} />

      <div className="grid grid-cols-3 gap-2">
        <Stat value={stats.completed} label={t('gr.completed')} />
        <Stat value={stats.reading} label={t('gr.reading')} />
        <Stat value={stats.pages} label={t('gr.pages')} />
        <Stat value={stats.summaries} label={t('gr.summaries')} />
        <Stat value={stats.notes} label={t('gr.notes')} />
        <Stat value={stats.quotes} label={t('gr.quotes')} />
      </div>

      <SectionTitle>{t('gr.activity')}</SectionTitle>
      <Card>
        <p className="mb-3 min-h-[20px] text-sm text-ink-500 dark:text-ink-400" aria-live="polite">
          {hovered ? t('gr.activityDetail', { m: monthName(hovered.key), f: hovered.finished, n: hovered.entries }) : t('gr.activityHint')}
        </p>
        <div className="flex h-32 items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
          {stats.months.map((m, i) => {
            const total = m.finished + m.entries;
            return (
              <button
                key={m.key}
                className="flex h-full flex-1 flex-col items-center justify-end"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onClick={() => setHover(i)}
                aria-label={t('gr.activityDetail', { m: monthName(m.key), f: m.finished, n: m.entries })}
              >
                <div
                  className={`w-full max-w-[26px] rounded-t-[4px] transition ${hover === i ? 'bg-sage-700 dark:bg-sage-300' : 'bg-sage-500 dark:bg-sage-400'}`}
                  style={{ height: total ? `${Math.max(4, (total / max) * 100)}%` : '2px', opacity: total ? 1 : 0.25 }}
                />
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-[2px] border-t border-ink-200 pt-1.5 dark:border-ink-800">
          {stats.months.map((m, i) => (
            <span key={m.key} className={`flex-1 truncate text-center text-[10px] ${hover === i ? 'text-ink-800 dark:text-ink-100' : 'text-ink-400'}`}>
              {monthName(m.key, 'short').slice(0, 3)}
            </span>
          ))}
        </div>
      </Card>

      <SectionTitle>{t('gr.byType')}</SectionTitle>
      <Card>
        <Bars rows={stats.byType} />
      </Card>

      {stats.byCat.length > 0 && (
        <>
          <SectionTitle>{t('gr.byCat')}</SectionTitle>
          <Card>
            <Bars rows={stats.byCat} />
          </Card>
        </>
      )}

      <p className="mt-8 text-center font-serif text-sm italic text-ink-400">{t('app.tagline')}</p>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-200/60 dark:bg-ink-900 dark:ring-ink-800">
      <p className="font-serif text-2xl font-semibold tabular-nums">{value.toLocaleString()}</p>
      <p className="mt-0.5 text-xs leading-tight text-ink-500 dark:text-ink-400">{label}</p>
    </div>
  );
}

/** Single-hue horizontal bars with direct value labels (doubles as the table view). */
function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,8rem)_1fr_2rem] items-center gap-3 text-sm" title={`${r.label}: ${r.n}`}>
          <span className="truncate text-ink-600 dark:text-ink-300">{r.label}</span>
          <span className="h-2.5 rounded-r-[4px] bg-sage-500 dark:bg-sage-400" style={{ width: `${(r.n / max) * 100}%` }} />
          <span className="text-right tabular-nums text-ink-700 dark:text-ink-200">{r.n}</span>
        </li>
      ))}
    </ul>
  );
}
