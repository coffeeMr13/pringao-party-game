import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.databaseURL &&
    firebaseConfig.projectId
);

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;
let cachedAuth: Auth | null = null;
let authPromise: Promise<string | null> | null = null;

function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null;
  if (!cachedApp) {
    cachedApp =
      getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getFirebaseDb(): Database | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedDb) {
    cachedDb = getDatabase(app);
  }
  return cachedDb;
}

/**
 * Transparently signs each mobile player in via Firebase Anonymous Auth so
 * Realtime Database rules can block unauthenticated bots (`auth != null`).
 * Returns null gracefully if Anonymous Auth isn't enabled yet in console.
 */
export function ensureFirebaseAuth(): Promise<string | null> {
  const app = getFirebaseApp();
  if (!app || typeof window === "undefined") return Promise.resolve(null);

  if (!cachedAuth) {
    cachedAuth = getAuth(app);
  }
  if (cachedAuth.currentUser) {
    return Promise.resolve(cachedAuth.currentUser.uid);
  }
  if (authPromise) return authPromise;

  authPromise = signInAnonymously(cachedAuth)
    .then((cred) => cred.user.uid)
    .catch(() => {
      authPromise = null;
      return null;
    });

  return authPromise;
}
