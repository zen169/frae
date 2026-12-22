import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';

function readEnv(key: keyof ImportMetaEnv): string {
  const val = import.meta.env[key];
  return typeof val === 'string' ? val.trim() : '';
}

const firebaseConfig = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY'),
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readEnv('VITE_FIREBASE_APP_ID')
};

const hasAllKeys = Object.values(firebaseConfig).every((value) => value.length > 0);

let firestoreInstance: Firestore | null = null;
let configured = false;

if (hasAllKeys) {
  try {
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    firestoreInstance = getFirestore(app);
    configured = true;
  } catch (err) {
    console.warn('[Frae] Firebase init failed; falling back to localStorage mode.', err);
    firestoreInstance = null;
    configured = false;
  }
}

/** Null when Firebase env vars are missing/empty so the app falls back to localStorage safely. */
export const db: Firestore | null = firestoreInstance;
export const isFirebaseConfigured: boolean = configured;

