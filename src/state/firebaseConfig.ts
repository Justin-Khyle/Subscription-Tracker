import type { FirebaseOptions } from 'firebase/app';

// From Firebase console > Project settings > Your apps. These values only identify
// the project and are safe to publish; firestore.rules decides who can read or change data.
export const firebaseConfig: FirebaseOptions | null = import.meta.env.VITE_EMULATOR
  ? { apiKey: 'demo', projectId: 'demo-tracker', authDomain: 'localhost', appId: 'demo' }
  : {
      apiKey: 'AIzaSyBsIwhkA6rLXUEpd8YLpJiWgeZ5NI7iepE',
      authDomain: 'subscription-tracker-d118f.firebaseapp.com',
      projectId: 'subscription-tracker-d118f',
      storageBucket: 'subscription-tracker-d118f.firebasestorage.app',
      messagingSenderId: '225054322702',
      appId: '1:225054322702:web:52c92744d6a9337d684c5f',
    };
