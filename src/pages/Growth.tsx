import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { Card, Empty, PageHeader, SectionTitle } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { SOURCE_TYPES } from '../sourceTypes';

const MONTHS_BACK = 12;

export function Growth() {
  const { data } = useStore();
  const [hover, setHover] = useState<number | null>(null);

  const stats = useMemo(() => {
    const completed = data.sources.filter((s) => s.status === 'completed');
    const reading = data.sources.filter((s) => s.status === 'reading');
    const pages = data.sources
      .filter((s) => s.type === 'book')
      .reduce((sum, s) => sum + (s.status === 'completed' ? s.total_pages ?? s.current_page ?? 0 : s.current_page ?? 0), 0);
    const byType = SOURCE_TYPES.map((t) => ({ label: t.label, icon: t.icon, n: completed.filter((s) => s.type === t.id).length })).filter((x) => x.n > 0);
    const allByType = SOURCE_TYPES.map((t) => ({ label: t.short, n: data.sources.filter((s) => s.type === t.id).length })).filter((x) => x.n > 0);
    const byCat = [
      ...data.categories.map((c) => ({ label: c.name, n: data.sources.filter((s) => s.category_id === c.id).length })),
      { label: 'No category', n: data.sources.filter((s) => !s.category_id).length },
    ]
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n);

    const months: { key: string; label: string; finished: number; entries: number }[] = [];
    const d = new Date();
    d.setDate(1);
    for (let i = MONTHS_BACK - 1; i >= 0; i--) {
      const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
      const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: m.toLocaleDateString(undefined, { month: 'short' }),
        finished: completed.filter((s) => (s.finished_at || s.updated_at).startsWith(key)).length,
        entries: data.entries.filter((e) => e.created_at.startsWith(key)).length,
      });
    }
    return {
      completed: completed.length,
      reading: reading.length,
      pages,
      thoughts: data.entries.filter((e) => e.kind !== 'quote').length,
      quotes: data.entries.filter((e) => e.kind === 'quote').length,
      summaries: data.summaries.length,
      byType,
      allByType,
      byCat,
      months,
    };
  }, [data]);

  if (data.sources.length === 0 && data.entries.length === 0) {
    return (
      <div>
        <PageHeader title="My Growth" />
        <Empty icon="growth" title="Your growth will show here" text="Purely informative – no points, no rankings, no pressure." />
      </div>
    );
  }

  const max = Math.max(1, ...stats.months.map((m) => m.finished + m.entries));
  const hovered = hover != null ? stats.months[hover] : null;

  return (
    <div>
      <PageHeader title="My Growth" subtitle="Purely informative – no points, no rankings, no pressure." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat icon="check" value={stats.completed} label="Sources completed" />
        <Stat icon="book" value={stats.reading} label="Currently reading" />
        <Stat icon="bulb" value={stats.thoughts} label="Thoughts & notes" />
        <Stat icon="quote" value={stats.quotes} label="Quotes" />
        <Stat icon="summaries" value={stats.summaries} label="Summaries" />
        <Stat icon="library" value={stats.pages} label="Pages read (books)" />
      </div>

      <SectionTitle>Reading activity – last 12 months</SectionTitle>
      <Card>
        <p className="mb-3 min-h-[20px] text-sm text-ink-500 dark:text-ink-400" aria-live="polite">
          {hovered
            ? `${new Date(hovered.key + '-01').toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}: ${hovered.finished} completed · ${hovered.entries} entries`
            : 'Sources completed and entries captured per month'}
        </p>
        <div className="flex h-36 items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
          {stats.months.map((m, i) => {
            const total = m.finished + m.entries;
            return (
              <button
                key={m.key}
                className="group flex h-full flex-1 flex-col items-center justify-end"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onClick={() => setHover(i)}
                aria-label={`${m.label}: ${m.finished} completed, ${m.entries} entries`}
              >
                <div
                  className={`w-full max-w-[28px] rounded-t-[4px] transition ${hover === i ? 'bg-sage-700 dark:bg-sage-300' : 'bg-sage-500 dark:bg-sage-400'}`}
                  style={{ height: total ? `${Math.max(4, (total / max) * 100)}%` : '2px', opacity: total ? 1 : 0.25 }}
                />
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-[2px] border-t border-ink-200 pt-1.5 dark:border-ink-800">
          {stats.months.map((m, i) => (
            <span key={m.key} className={`flex-1 text-center text-[10px] ${hover === i ? 'text-ink-800 dark:text-ink-100' : 'text-ink-400'}`}>
              {m.label.slice(0, 3)}
            </span>
          ))}
        </div>
      </Card>

      {stats.byType.length > 0 && (
        <>
          <SectionTitle>Completed by source type</SectionTitle>
          <Card>
            <Bars rows={stats.byType} />
          </Card>
        </>
      )}

      <SectionTitle>Library by source type</SectionTitle>
      <Card>
        <Bars rows={stats.allByType} />
      </Card>

      {stats.byCat.length > 0 && (
        <>
          <SectionTitle>Library by category</SectionTitle>
          <Card>
            <Bars rows={stats.byCat} />
          </Card>
        </>
      )}

      <p className="mt-8 text-center text-sm italic text-ink-400">Read with purpose. Grow at your own pace.</p>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: IconName; value: number; label: string }) {
  return (
    <Card className="!p-4">
      <Icon name={icon} className="mb-2 w-5 h-5 text-sage-600 dark:text-sage-300" />
      <p className="font-serif text-3xl font-semibold tabular-nums">{value.toLocaleString()}</p>
      <p className="text-[13px] text-ink-500 dark:text-ink-400">{label}</p>
    </Card>
  );
}

/** Single-hue horizontal bars with direct value labels (doubles as the table view). */
function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,9rem)_1fr_2rem] items-center gap-3 text-sm" title={`${r.label}: ${r.n}`}>
          <span className="truncate text-ink-600 dark:text-ink-300">{r.label}</span>
          <span className="h-2.5 rounded-r-[4px] bg-sage-500 dark:bg-sage-400" style={{ width: `${(r.n / max) * 100}%` }} />
          <span className="text-right tabular-nums text-ink-700 dark:text-ink-200">{r.n}</span>
        </li>
      ))}
    </ul>
  );
}
