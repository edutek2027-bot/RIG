import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Icon, Logo, type IconName } from './Icon';
import { useUI } from './Overlays';
import { useStore } from '../data/store';
import { useI18n } from '../i18n';
import { cx } from '../lib/util';

const NAV: { to: string; key: string; icon: IconName }[] = [
  { to: '/', key: 'nav.home', icon: 'home' },
  { to: '/library', key: 'nav.library', icon: 'library' },
  { to: '/notes', key: 'nav.notes', icon: 'summaries' },
  { to: '/collections', key: 'nav.collections', icon: 'collections' },
  { to: '/growth', key: 'nav.growth', icon: 'growth' },
];

function Wordmark({ small }: { small?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo className={small ? 'w-7 h-7' : 'w-9 h-9'} />
      <span className="leading-none">
        <span className={cx('block font-serif font-semibold tracking-wide', small ? 'text-lg' : 'text-xl')}>RIG</span>
        <span className="mt-0.5 block text-[10px] tracking-wide text-ink-500 dark:text-ink-400">Read · Inspire · Grow</span>
      </span>
    </span>
  );
}

export function Layout() {
  const ui = useUI();
  const { t, lang } = useI18n();
  const { syncError } = useStore();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-ink-50 text-ink-900 dark:bg-ink-950 dark:text-ink-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-ink-200/70 px-4 py-6 dark:border-ink-800 lg:flex">
        <Link to="/" className="mb-10 px-2">
          <Wordmark />
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition',
                  isActive ? 'bg-white font-medium text-sage-700 shadow-sm dark:bg-ink-900 dark:text-sage-300' : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-900',
                )
              }
            >
              <Icon name={n.icon} />
              {t(n.key)}
            </NavLink>
          ))}
        </nav>
        <button onClick={ui.quickAdd} className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-sage-600 px-4 py-3 font-medium text-white hover:bg-sage-700 dark:bg-sage-500 dark:text-ink-950">
          <Icon name="plus" /> {t('home.addSource')}
        </button>
        <NavLink
          to="/settings"
          className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px]', isActive ? 'bg-white dark:bg-ink-900' : 'text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-900')}
        >
          <Icon name="settings" /> {t('nav.settings')}
        </NavLink>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-ink-50/90 px-4 pb-2 pt-[max(10px,env(safe-area-inset-top))] backdrop-blur-md dark:bg-ink-950/90 lg:hidden">
        <Link to="/">
          <Wordmark small />
        </Link>
        <Link to="/settings" className="flex items-center gap-1.5 rounded-xl py-2 pl-2 pr-1 text-ink-500" aria-label={t('nav.settings')}>
          <span className="rounded-md border border-ink-200 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide dark:border-ink-700">{lang.toUpperCase()}</span>
          <Icon name="settings" />
        </Link>
      </header>

      {syncError && <div className="bg-amber-400/15 px-4 py-2 text-center text-[13px] text-ink-700 dark:text-ink-200 lg:ml-60">{t('c.failed', { msg: syncError })}</div>}

      <main className="px-4 pb-[calc(110px+env(safe-area-inset-bottom))] pt-4 lg:pb-16 lg:pl-[calc(15rem+2.5rem)] lg:pr-10 lg:pt-10">
        <div className="mx-auto max-w-3xl">
          <Outlet />
        </div>
      </main>

      {/* Floating add button (mobile/tablet) */}
      <button
        onClick={ui.quickAdd}
        aria-label={t('home.addSource')}
        className="fixed bottom-[calc(74px+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-sage-600 text-white shadow-lg shadow-sage-900/20 transition active:scale-95 dark:bg-sage-500 dark:text-ink-950 lg:hidden"
      >
        <Icon name="plus" className="w-7 h-7" />
      </button>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200/60 bg-ink-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-ink-800/60 dark:bg-ink-950/95 lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                cx('flex flex-col items-center gap-1 py-2 text-[10.5px] font-medium transition', isActive ? 'text-sage-700 dark:text-sage-300' : 'text-ink-400 dark:text-ink-500')
              }
            >
              <Icon name={n.icon} className="w-[22px] h-[22px]" />
              <span className="max-w-full truncate px-0.5">{t(n.key)}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
