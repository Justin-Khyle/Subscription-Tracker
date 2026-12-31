import { ChartColumn, Layers, Settings } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useStore } from '../state/store';
import { Dialogs } from './Dialogs';

export function Layout({ children }: { children: ReactNode }) {
  const { notice, notify, connection, calendarError } = useStore();
  const { pathname } = useLocation();

  // Confirmations expire on their own so an old message never follows the user around.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => notify(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice, notify]);

  return (
    <>
      <header className="top">
        <Link to="/" className="brand" aria-label="Subscriptions home">Subscriptions</Link>
        <nav aria-label="Main">
          <NavLink to="/" className={() => (pathname === '/' || pathname.startsWith('/subscriptions') ? 'active' : '')}><Layers size={20} aria-hidden="true" /> Home</NavLink>
          <NavLink to="/spending"><ChartColumn size={20} aria-hidden="true" /> Spending</NavLink>
          <NavLink to="/preferences"><Settings size={20} aria-hidden="true" /> Settings</NavLink>
        </nav>
      </header>
      <main>
        {/* The live region stays mounted so screen readers announce each new message. */}
        <div role="status">
          {notice && (
            <div className="banner">
              <span>{notice}</span>
              <button type="button" onClick={() => notify('')}>Dismiss</button>
            </div>
          )}
        </div>
        {connection === 'stale' && <p className="muted">Showing the copy saved on this device while your latest data loads.</p>}
        {calendarError && <Link to="/preferences" className="alert">A calendar reminder needs attention. Open Settings to fix it.</Link>}
        {children}
      </main>
      <Dialogs />
    </>
  );
}
