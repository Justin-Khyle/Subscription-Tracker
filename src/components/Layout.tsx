import { ChartColumn, Layers, LayoutDashboard, Settings } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { useStore } from '../state/store';
import { Dialogs } from './Dialogs';

export function Layout({ children }: { children: ReactNode }) {
  const { notice, notify, connection, calendarError } = useStore();

  // Confirmations expire on their own so an old message never follows the user around.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => notify(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice, notify]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="brand" aria-label="Subscriptions home"><Layers size={20} aria-hidden="true" /> Subscriptions</Link>
        <nav aria-label="Main">
          <NavLink to="/" end><LayoutDashboard size={20} aria-hidden="true" /> Dashboard</NavLink>
          <NavLink to="/subscriptions"><Layers size={20} aria-hidden="true" /> Subscriptions</NavLink>
          <NavLink to="/spending"><ChartColumn size={20} aria-hidden="true" /> Spending</NavLink>
          <NavLink to="/preferences"><Settings size={20} aria-hidden="true" /> Settings</NavLink>
        </nav>
      </aside>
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
    </div>
  );
}
