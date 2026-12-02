import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { EntryCard, SourceRow, SourceTile } from '../components/Cards';
import { Empty, SectionTitle } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { relDate } from '../lib/util';
import { typeConfig } from '../sourceTypes';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Dashboard() {
  const { data } = useStore();
  const ui = useUI();
  const [seed, setSeed] = useState(() => Math.random());

  const reading = data.sources.filter((s) => s.status === 'reading');
  const toRead = data.sources.filter((s) => s.status === 'to_read').slice(0, 6);
  const recentEntries = useMemo(() => [...data.entries].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4), [data.entries]);
  const recentSummaries = useMemo(() => [...data.summaries].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 3), [data.summaries]);

  const archive = useMemo(() => {
    const old = data.entries.filter((e) => Date.now() - new Date(e.created_at).getTime() > 3 * 86400000);
    const pool = old.length ? old : [];
    return pool.length ? pool[Math.floor(seed * pool.length)] : null;
  }, [data.entries, seed]);

  const thisYear = new Date().getFullYear().toString();
  const completedThisYear = data.sources.filter((s) => s.status === 'completed' && (s.finished_at || s.updated_at).startsWith(thisYear)).length;
  const entriesThisMonth = data.entries.filter((e) => e.created_at.slice(0, 7) === new Date().toISOString().slice(0, 7)).length;

  const isEmpty = data.sources.length === 0 && data.entries.length === 0;

  return (
    <div>
      <header className="mb-6">
        <p className="text-sm text-ink-500 dark:text-ink-400">{greeting()}</p>
        <h1 className="font-serif text-[30px] font-semibold leading-tight">My RIG</h1>
        <p className="mt-1 text-sm italic text-ink-500 dark:text-ink-400">Read with purpose. Grow at your own pace.</p>
      </header>

      <div className="mb-8 grid grid-cols-3 gap-2 sm:gap-3">
        <QuickButton icon="book" label="Add a Source" onClick={() => ui.editSource()} />
        <QuickButton icon="bulb" label="Add a Thought" onClick={() => ui.editEntry({ kind: 'thought' })} />
        <QuickButton icon="quote" label="Add a Quote" onClick={() => ui.editEntry({ kind: 'quote' })} />
      </div>

      {isEmpty && (
        <Empty
          icon="sparkle"
          title="Welcome to RIG"
          text="Capture anything you read – a book, a single newspaper article, a study or a verse – and the thoughts it sparks. No goals, no streaks. Just curiosity."
        />
      )}

      {reading.length > 0 && (
        <>
          <SectionTitle action={<Link to="/library?status=reading" className="text-sm text-sage-700 dark:text-sage-300">All</Link>}>Currently reading</SectionTitle>
          <div className="space-y-2">
            {reading.slice(0, 4).map((s) => (
              <SourceRow key={s.id} source={s} />
            ))}
          </div>
        </>
      )}

      {archive && (
        <>
          <SectionTitle
            action={
              <button onClick={() => setSeed(Math.random())} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Another one">
                <Icon name="shuffle" className="w-4 h-4" />
              </button>
            }
          >
            From your archive
          </SectionTitle>
          <EntryCard entry={archive} compact />
        </>
      )}

      {recentEntries.length > 0 && (
        <>
          <SectionTitle action={<Link to="/thoughts" className="text-sm text-sage-700 dark:text-sage-300">All</Link>}>Recent thoughts & quotes</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {recentEntries.map((e) => (
              <EntryCard key={e.id} entry={e} compact />
            ))}
          </div>
        </>
      )}

      {toRead.length > 0 && (
        <>
          <SectionTitle action={<Link to="/library?status=to_read" className="text-sm text-sage-700 dark:text-sage-300">All</Link>}>Reading list</SectionTitle>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
            {toRead.map((s) => (
              <div key={s.id} className="w-[104px] shrink-0">
                <SourceTile source={s} />
              </div>
            ))}
          </div>
        </>
      )}

      {recentSummaries.length > 0 && (
        <>
          <SectionTitle action={<Link to="/summaries" className="text-sm text-sage-700 dark:text-sage-300">All</Link>}>Recently edited summaries</SectionTitle>
          <div className="space-y-2">
            {recentSummaries.map((sum) => {
              const s = data.sources.find((x) => x.id === sum.source_id);
              const first = sum.sections.find((x) => x.text.trim());
              return (
                <Link key={sum.id} to={`/summaries/${sum.id}`} className="block rounded-2xl border border-ink-200/70 bg-white p-4 dark:border-ink-800 dark:bg-ink-900">
                  <div className="flex items-center gap-2 text-xs text-ink-500">
                    {s && <Icon name={typeConfig(s.type).icon} className="w-3.5 h-3.5" />}
                    <span>{relDate(sum.updated_at)}</span>
                  </div>
                  <p className="mt-1 font-medium">{s?.title ?? 'Summary'}{sum.title ? ` – ${sum.title}` : ''}</p>
                  {first && <p className="mt-1 line-clamp-2 text-sm text-ink-500 dark:text-ink-400">{first.text}</p>}
                </Link>
              );
            })}
          </div>
        </>
      )}

      {!isEmpty && (
        <>
          <SectionTitle action={<Link to="/growth" className="text-sm text-sage-700 dark:text-sage-300">My Growth</Link>}>A quiet look back</SectionTitle>
          <Link to="/growth" className="block rounded-2xl bg-gradient-to-br from-sage-50 to-ink-50 p-4 ring-1 ring-sage-100 dark:from-sage-900/40 dark:to-ink-900 dark:ring-sage-900">
            <p className="text-[15px] text-ink-700 dark:text-ink-200">
              {completedThisYear > 0 ? (
                <>This year you finished <b>{completedThisYear}</b> {completedThisYear === 1 ? 'source' : 'sources'}</>
              ) : (
                <>Your library holds <b>{data.sources.length}</b> {data.sources.length === 1 ? 'source' : 'sources'}</>
              )}
              {entriesThisMonth > 0 && (
                <>
                  {' '}and captured <b>{entriesThisMonth}</b> {entriesThisMonth === 1 ? 'thought' : 'thoughts'} this month
                </>
              )}
              .
            </p>
            <p className="mt-1 text-xs text-ink-500">No pressure. Just curiosity, reflection and growth.</p>
          </Link>
        </>
      )}
    </div>
  );
}

function QuickButton({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 rounded-2xl border border-ink-200/70 bg-white px-2 py-4 text-center text-[13px] font-medium text-ink-700 transition hover:border-sage-300 active:scale-[.98] dark:border-ink-800 dark:bg-ink-900 dark:text-ink-200"
    >
      <span className="rounded-xl bg-sage-50 p-2 text-sage-700 dark:bg-sage-900/50 dark:text-sage-200">
        <Icon name={icon} className="w-5 h-5" />
      </span>
      {label}
    </button>
  );
}
