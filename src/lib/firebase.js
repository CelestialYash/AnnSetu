import { initializeApp } from 'firebase/app'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { initializeAuth, browserSessionPersistence, browserLocalPersistence } from 'firebase/auth'

const env = import.meta.env
export const configured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID)

const app = configured ? initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}) : null

// Data is cached on the device (IndexedDB), so the app opens offline and queued changes sync when back online.
export const db = app && initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  ignoreUndefinedProperties: true,
})

// On the web each tab keeps its own sign-in, so a demo can run a kitchen and an NGO side by side.
// In the installed app (Capacitor) the sign-in persists between launches.
const isNativeApp = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.())
export const auth = app && initializeAuth(app, { persistence: isNativeApp ? browserLocalPersistence : browserSessionPersistence })
