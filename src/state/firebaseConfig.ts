import type { FirebaseOptions } from 'firebase/app';

// Paste the values from Firebase console > Project settings > Your apps. They only identify
// the project and are safe to publish; firestore.rules decides who can read or change data.
export const firebaseConfig: FirebaseOptions | null = import.meta.env.VITE_EMULATOR
  ? { apiKey: 'demo', projectId: 'demo-tracker', authDomain: 'localhost', appId: 'demo' }
  : null;
