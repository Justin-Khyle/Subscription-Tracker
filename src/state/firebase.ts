// The website version: Google sign-in, and one list in Firestore shared by the people named
// in firestore.rules. Only loaded by the website build.
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, initializeFirestore, onSnapshot, setDoc } from 'firebase/firestore';
import { firebaseConfig } from './firebaseConfig';
import { plans, readSettings, type Backend } from './platform';

const app = initializeApp(firebaseConfig!);
const auth = getAuth(app);
const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
if (import.meta.env.VITE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export const watchUser = (next: (email: string | null) => void) => onAuthStateChanged(auth, (user) => next(user && (user.email ?? '')));

export async function signIn() {
  if (import.meta.env.VITE_EMULATOR) {
    // Local tests have no Google window: use whichever address the test chose.
    const email = localStorage.getItem('test-email') ?? 'first@example.com';
    await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })));
    return;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}

export const leave = () => signOut(auth);

export function backend(): Backend {
  return {
    subscribe(onList, onSettings, onError) {
      // An empty answer from this device's own cache only means "not loaded yet".
      let confirmed = false;
      const stops = [
        onSnapshot(collection(db, 'subscriptions'), { includeMetadataChanges: true }, (snap) => {
          confirmed ||= !snap.metadata.fromCache;
          if (confirmed) onList(plans(snap.docs.map((d) => d.data())), true);
        }, onError),
        onSnapshot(doc(db, 'settings/main'), (snap) => { if (snap.exists() || !snap.metadata.fromCache) onSettings(readSettings(snap.data())); }, onError),
      ];
      return () => stops.forEach((stop) => stop());
    },
    save: (id, value) => (value ? setDoc(doc(db, 'subscriptions', id), value) : deleteDoc(doc(db, 'subscriptions', id))),
    saveSettings: (s) => setDoc(doc(db, 'settings/main'), s),
  };
}
