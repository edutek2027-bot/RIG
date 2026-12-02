import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Icon, Logo, type IconName } from './Icon';
import { useUI } from './Overlays';
import { useStore } from '../data/store';
import { cx } from '../lib/util';

const NAV: { to: string; label: string; short: string; icon: IconName }[] = [
  { to: '/', label: 'My RIG', short: 'Home', icon: 'home' },
  { to: '/library', label: 'My Library', short: 'Library', icon: 'library' },
  { to: '/thoughts', label: 'My Thoughts', short: 'Thoughts', icon: 'thoughts' },
  { to: '/summaries', label: 'My Summaries', short: 'Summaries', icon: 'summaries' },
  { to: '/collections', label: 'My Collections', short: 'Collections', icon: 'collections' },
  { to: '/growth', label: 'My Growth', short: 'Growth', icon: 'growth' },
];

export function Layout() {
  const ui = useUI();
  const { syncError, mode } = useStore();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-ink-50 text-ink-900 dark:bg-ink-950 dark:text-ink-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-ink-200/70 bg-ink-50 px-4 py-6 dark:border-ink-800 dark:bg-ink-950 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-3 px-2">
          <Logo className="w-9 h-9" />
          <div>
            <p className="font-serif text-xl font-semibold leading-none">RIG</p>
            <p className="mt-1 text-[11px] tracking-wide text-ink-500">Read · Inspire · Grow</p>
          </div>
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
                  isActive ? 'bg-white font-medium text-sage-700 shadow-sm ring-1 ring-ink-200/70 dark:bg-ink-900 dark:text-sage-300 dark:ring-ink-800' : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-900',
                )
              }
            >
              <Icon name={n.icon} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={ui.quickAdd} className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-sage-600 px-4 py-3 font-medium text-white hover:bg-sage-700 dark:bg-sage-500 dark:text-ink-950">
          <Icon name="plus" /> Capture
        </button>
        <NavLink
          to="/settings"
          className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px]', isActive ? 'bg-white dark:bg-ink-900' : 'text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-900')}
        >
          <Icon name="settings" /> Settings
          <span className="ml-auto text-[11px] text-ink-400">{mode === 'cloud' ? 'Synced' : 'On device'}</span>
        </NavLink>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-200/50 bg-ink-50/85 px-4 pb-2 pt-[max(8px,env(safe-area-inset-top))] backdrop-blur-md dark:border-ink-800/60 dark:bg-ink-950/85 lg:hidden">
        <Link to="/" className="flex items-center gap-2">
          <Logo className="w-7 h-7" />
          <span className="font-serif text-lg font-semibold">RIG</span>
        </Link>
        <Link to="/settings" className="rounded-xl p-2 text-ink-500" aria-label="Settings">
          <Icon name="settings" />
        </Link>
      </header>

      {syncError && (
        <div className="bg-amber-400/15 px-4 py-2 text-center text-[13px] text-ink-700 dark:text-ink-200 lg:ml-64">
          Sync problem: {syncError}. Your changes are kept on screen; please try again later.
        </div>
      )}

      <main className="px-4 pb-[calc(120px+env(safe-area-inset-bottom))] pt-5 lg:pb-16 lg:pl-[calc(16rem+2.5rem)] lg:pr-10 lg:pt-10">
        <div className="mx-auto max-w-4xl">
          <Outlet />
        </div>
      </main>

      {/* Floating capture button (mobile/tablet) */}
      <button
        onClick={ui.quickAdd}
        aria-label="Capture a thought, quote or source"
        className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-600 text-white shadow-lg shadow-sage-900/20 transition active:scale-95 dark:bg-sage-500 dark:text-ink-950 lg:hidden"
      >
        <Icon name="plus" className="w-7 h-7" />
      </button>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200/60 bg-ink-50/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-ink-800/60 dark:bg-ink-950/90 lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-6">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                cx('flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition', isActive ? 'text-sage-700 dark:text-sage-300' : 'text-ink-400 dark:text-ink-500')
              }
            >
              <Icon name={n.icon} className="w-[22px] h-[22px]" />
              {n.short}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
