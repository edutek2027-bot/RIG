import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../data/store';
import { useUI } from '../components/Overlays';
import { EntryCard, SourceRow, SourceTile } from '../components/Cards';
import { SectionTitle } from '../components/ui';
import { Icon } from '../components/Icon';
import { useT } from '../i18n';

function greetingKey() {
  const h = new Date().getHours();
  if (h < 5) return 'greet.night';
  if (h < 12) return 'greet.morning';
  if (h < 18) return 'greet.afternoon';
  return 'greet.evening';
}

export function Dashboard() {
  const { data } = useStore();
  const ui = useUI();
  const t = useT();

  const reading = data.sources.filter((s) => s.status === 'reading');
  const toRead = data.sources.filter((s) => s.status === 'to_read').slice(0, 8);
  const recent = useMemo(() => [...data.entries].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3), [data.entries]);
  const isEmpty = data.sources.length === 0 && data.entries.length === 0;
  const all = (to: string) => (
    <Link to={to} className="text-sm text-sage-700 dark:text-sage-300">
      {t('c.all')}
    </Link>
  );

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-serif text-[28px] font-semibold leading-tight">{t(greetingKey())}</h1>
        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
          {isEmpty ? t('app.tagline') : t('home.stats', { s: data.sources.length, n: data.entries.length + data.summaries.length })}
        </p>
      </header>

      <button
        onClick={() => ui.editSource()}
        className="mb-3 flex w-full items-center gap-4 rounded-2xl bg-sage-600 px-5 py-4 text-left text-white shadow-sm transition active:scale-[.99] dark:bg-sage-500 dark:text-ink-950"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
          <Icon name="plus" className="w-6 h-6" />
        </span>
        <span>
          <span className="block text-[16px] font-semibold">{t('home.addSource')}</span>
          <span className="block text-sm opacity-80">{t('home.addSourceHint')}</span>
        </span>
      </button>
      {isEmpty ? <p className="mb-8 px-1 text-sm text-ink-500 dark:text-ink-400">{t('home.how')}</p> : <div className="mb-8" />}


      {reading.length > 0 && (
        <>
          <SectionTitle action={reading.length > 3 ? all('/library?status=reading') : undefined}>{t('home.reading')}</SectionTitle>
          <div className="space-y-2">
            {reading.slice(0, 3).map((s) => (
              <SourceRow key={s.id} source={s} />
            ))}
          </div>
        </>
      )}

      {toRead.length > 0 && (
        <>
          <SectionTitle action={all('/library?status=to_read')}>{t('home.toRead')}</SectionTitle>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
            {toRead.map((s) => (
              <div key={s.id} className="w-[96px] shrink-0">
                <SourceTile source={s} />
              </div>
            ))}
          </div>
        </>
      )}

      {recent.length > 0 && (
        <>
          <SectionTitle action={all('/search?scope=notes')}>{t('home.recent')}</SectionTitle>
          <div className="space-y-3">
            {recent.map((e) => (
              <EntryCard key={e.id} entry={e} compact />
            ))}
          </div>
        </>
      )}

      {!isEmpty && <p className="mt-10 text-center font-serif text-sm italic text-ink-400">{t('app.tagline')}</p>}
    </div>
  );
}
