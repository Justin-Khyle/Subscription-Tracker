// Shown around the app on the website only: nothing loads until someone signs in.
import { Layers } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { needsSignIn, website } from '../state/platform';

const REASONS: Record<string, string> = {
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site, then try again.',
  'auth/network-request-failed': 'You seem to be offline. Check your connection and try again.',
  'auth/unauthorized-domain': 'This web address has not been allowed in Firebase yet.',
};

export function SignInGate({ children }: { children: ReactNode }) {
  // undefined: still finding out. null: signed out.
  const [user, setUser] = useState<string | null | undefined>(needsSignIn ? undefined : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!needsSignIn) return;
    let stop = () => {};
    let gone = false;
    website().then((site) => { if (!gone) stop = site.watchUser(setUser); }, () => setError('The page did not load fully. Check your connection and reload.'));
    return () => { gone = true; stop(); };
  }, []);

  const signIn = async () => {
    setBusy(true);
    setError('');
    try {
      await (await website()).signIn();
    } catch (e) {
      const code = (e as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') setError(REASONS[code] ?? 'Sign-in did not work. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (typeof user === 'string') return <div key={user} className="contents">{children}</div>;
  return (
    <main className="sign-in">
      <section className="card empty">
        <h1 className="row gap-small"><Layers size={28} aria-hidden="true" /> Subscriptions</h1>
        {user === undefined && !error && <p role="status">Loading…</p>}
        {user === null && (
          <>
            <p>Sign in to see your shared list of subscriptions, renewals and spending.</p>
            <button type="button" className="button" disabled={busy} onClick={() => void signIn()}>{busy ? 'Waiting for Google…' : 'Sign in with Google'}</button>
          </>
        )}
        <div role="status">{error && <p className="error">{error}</p>}</div>
      </section>
    </main>
  );
}
