import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

export const firebaseAktif = Boolean(
  config.apiKey && config.authDomain && config.projectId && config.appId,
)

export const firebaseApp: FirebaseApp | null = firebaseAktif
  ? getApps().length > 0
    ? getApp()
    : initializeApp(config)
  : null

export const firebaseAuth: Auth | null = firebaseApp ? getAuth(firebaseApp) : null
export const firebaseDb: Firestore | null = firebaseApp ? getFirestore(firebaseApp) : null

/** Menghapus properti bernilai `undefined` secara rekursif agar aman dikirim ke Firestore. */
export function bersihkanUndefined<T>(nilai: T): T {
  if (Array.isArray(nilai)) {
    return nilai.map((item) => bersihkanUndefined(item)) as unknown as T
  }
  if (nilai !== null && typeof nilai === 'object') {
    const hasil: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(nilai)) {
      if (v !== undefined) hasil[k] = bersihkanUndefined(v)
    }
    return hasil as T
  }
  return nilai
}
