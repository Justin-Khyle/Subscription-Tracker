import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Detail } from './pages/Detail';
import { Settings } from './pages/Settings';
import { Spending } from './pages/Spending';
import { Subscriptions } from './pages/Subscriptions';
import { open as openState } from './state/draft';
import { useStore } from './state/store';

export function App() {
  const { pathname } = useLocation();
  const { connection } = useStore();
  // Braces matter: newer browsers return a Promise from scrollTo, and returning it
  // from an effect would make React try to call it as the cleanup function.
  useEffect(() => {
    openState.path = pathname;
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Layout>
      {connection === 'loading' && <p role="status" className="plain-status">Loading your subscriptions…</p>}
      {connection === 'failed' && (
        <section className="card empty">
          <h1>Your saved data can’t be reached</h1>
          <p>Nothing has been lost. Check that you are online and signed in to Claude, then reload this page.</p>
        </section>
      )}
      {(connection === 'ready' || connection === 'stale') && <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        <Route path="/subscriptions/:id" element={<Detail />} />
        <Route path="/spending" element={<Spending />} />
        <Route path="/preferences" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
    </Layout>
  );
}
