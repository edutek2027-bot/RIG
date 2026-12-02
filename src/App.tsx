import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './data/store';
import { UIProvider } from './components/Overlays';
import { Layout } from './components/Layout';
import { ThemeProvider } from './theme';
import { Dashboard } from './pages/Dashboard';
import { Library } from './pages/Library';
import { SourceDetail } from './pages/SourceDetail';
import { Thoughts } from './pages/Thoughts';
import { Summaries, SummaryEditor } from './pages/Summaries';
import { CollectionDetail, Collections } from './pages/Collections';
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
          <Route path="/thoughts" element={<Thoughts />} />
          <Route path="/summaries" element={<Summaries />} />
          <Route path="/summaries/:id" element={<SummaryEditor />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/collections/:id" element={<CollectionDetail />} />
          <Route path="/growth" element={<Growth />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </UIProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <StoreProvider>
          <Gate />
        </StoreProvider>
      </HashRouter>
    </ThemeProvider>
  );
}
