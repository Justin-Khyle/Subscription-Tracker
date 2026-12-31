import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Detail } from './pages/Detail';
import { Settings } from './pages/Settings';
import { Spending } from './pages/Spending';
import { Subscriptions } from './pages/Subscriptions';
import { open as openState } from './state/draft';
import { needsSignIn, website } from './state/platform';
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
          <p>Nothing has been lost. Check that you are online and {needsSignIn ? 'signed in' : 'signed in to Claude'}, then reload this page.</p>
        </section>
      )}
      {connection === 'denied' && (
        <section className="card empty">
          <h1>This account can’t open the list</h1>
          <p>Sign out and choose the Google account that was given access.</p>
          <button type="button" className="button" onClick={() => void website().then((site) => site.leave())}>Sign out</button>
        </section>
      )}
      {(connection === 'ready' || connection === 'stale') && <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        <Route path="/subscriptions/:id" element={<Detail />} />
        <Route path="/spending" element={<Spending />} />
        <Route path="/preferences" element={<Settings />} />
        <Route path="/settings" element={<Navigate to="/preferences" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
    </Layout>
  );
}
