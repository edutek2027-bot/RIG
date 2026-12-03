import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './data/store';
import { UIProvider } from './components/Overlays';
import { Layout } from './components/Layout';
import { ThemeProvider } from './theme';
import { Dashboard } from './pages/Dashboard';
import { Library } from './pages/Library';
import { SourceDetail } from './pages/SourceDetail';
import { Search } from './pages/Search';
import { SummaryEditor } from './pages/Summaries';
import { Splash } from './components/Splash';
import { I18nProvider } from './i18n';
import { useCallback, useState } from 'react';
import { CollectionDetail } from './pages/Collections';
import { Growth } from './pages/Growth';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { Print } from './pages/Print';
import { Logo } from './components/Icon';
import { isCloudConfigured } from './data/backend';

function Gate() {
  const { ready, session } = useStore();
  if (isCloudConfigured && !session) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }
  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ink-50 dark:bg-ink-950">
        <Logo className="w-12 h-12 animate-pulse" />
      </div>
    );
  }
  return (
    <UIProvider>
      <Routes>
        <Route path="/print" element={<Print />} />
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:id" element={<SourceDetail />} />
          <Route path="/search" element={<Search />} />
          <Route path="/notes" element={<Navigate to="/search" replace />} />
          <Route path="/thoughts" element={<Navigate to="/search?scope=notes" replace />} />
          <Route path="/summaries" element={<Navigate to="/search?scope=summaries" replace />} />
          <Route path="/summaries/:id" element={<SummaryEditor />} />
          <Route path="/collections" element={<Navigate to="/library?tab=collections" replace />} />
          <Route path="/collections/:id" element={<CollectionDetail />} />
          <Route path="/growth" element={<Growth />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </UIProvider>
  );
}

function shouldShowSplash() {
  try {
    if (sessionStorage.getItem('rig.splash')) return false;
    sessionStorage.setItem('rig.splash', '1');
  } catch {
    /* ignore */
  }
  return !location.hash.startsWith('#/print');
}

export default function App() {
  const [splash, setSplash] = useState(shouldShowSplash);
  const hide = useCallback(() => setSplash(false), []);
  return (
    <I18nProvider>
      <ThemeProvider>
        <HashRouter>
          <StoreProvider>
            <Gate />
          </StoreProvider>
        </HashRouter>
        {splash && <Splash onDone={hide} />}
      </ThemeProvider>
    </I18nProvider>
  );
}
