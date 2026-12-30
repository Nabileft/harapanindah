import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDjDczdIFamAU2g3izVujNaHYolHlRfxZI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'harapan-indah.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'harapan-indah',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'harapan-indah.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '728374081295',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:728374081295:web:2c54b4d1cd277d409cb07a',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-5JTFTS3QF6',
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
