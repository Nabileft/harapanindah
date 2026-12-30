import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { firebaseAktif, firebaseAuth, firebaseDb } from '../../lib/firebase'
import {
  adalahAdmin,
  adalahAkun,
  bisaKelolaData,
  hapusSesi,
  muatDaftarAkun,
  muatSesi,
  normalisasiUsername,
  simpanDaftarAkun,
  simpanSesi,
  type Akun,
} from './storage'

export { adalahAdmin, adalahAkun, bisaKelolaData }
export type { Akun }

type HasilAuth = { ok: true } | { ok: false; pesan: string }

export type PenggunaContextValue = {
  /** Username akun yang sedang login, atau null kalau belum masuk. */
  username: string | null
  /** Detail akun aktif, atau null kalau belum masuk. */
  akun: Akun | null
  /** True bila akun aktif adalah admin penuh. */
  isAdmin: boolean
  /** True bila proyek terhubung ke Firebase Auth & Cloud Firestore. */
  modeFirebase: boolean
  /** True setelah status autentikasi awal selesai dibaca. */
  siap: boolean
  /** Masuk cepat sebagai salah satu anggota tongkrongan (khusus fallback lokal). */
  masukAnggota: (nama: string) => void
  /** Masuk memakai username & kata sandi. */
  masukAkun: (input: { username: string; sandi: string }) => Promise<HasilAuth>
  /** Daftar akun baru lalu langsung masuk. */
  daftarAkun: (input: { username: string; nama: string; sandi: string }) => Promise<HasilAuth>
  /** Masuk dengan Firebase Custom Token (untuk integrasi SSO bayar.didul.site nanti). */
  masukDenganToken: (customToken: string) => Promise<HasilAuth>
  /** Keluar dari sesi saat ini. */
  keluar: () => void
}

const emailDariUsername = (username: string) => `${username}@harapanindah.local`

function pesanErrorFirebase(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Username atau kata sandi salah.'
    case 'auth/email-already-in-use':
      return 'Username tersebut sudah terdaftar. Silakan masuk atau pakai username lain.'
    case 'auth/weak-password':
      return 'Kata sandi minimal 6 karakter.'
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan lalu coba lagi.'
    default:
      return err instanceof Error ? err.message : 'Gagal memproses akun.'
  }
}

const PenggunaContext = createContext<PenggunaContextValue | null>(null)

/**
 * Provider akun: otomatis memakai Firebase Auth bila env Firebase terisi,
 * dan fallback ke localStorage bila belum dikonfigurasi.
 */
export function PenggunaProvider({ children }: { children: ReactNode }) {
  const [akun, setAkun] = useState<Akun | null>(() => (firebaseAktif ? null : muatSesi()))
  const [siap, setSiap] = useState<boolean>(() => !firebaseAktif)

  useEffect(() => {
    if (!firebaseAktif || !firebaseAuth || !firebaseDb) return
    const db = firebaseDb
    let aktif = true

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      if (!aktif) return
      if (!user) {
        setAkun(null)
        setSiap(true)
        return
      }

      const usernameAwal = normalisasiUsername(user.email?.split('@')[0] ?? '') || user.uid.slice(0, 16)
      const namaAwal = user.displayName?.trim() || usernameAwal
      let sesi: Akun = { uid: user.uid, username: usernameAwal, nama: namaAwal }

      try {
        const snap = await getDoc(doc(db, 'users', user.uid))
        if (snap.exists()) {
          const data = snap.data() as { username?: unknown; nama?: unknown }
          const u = typeof data.username === 'string' ? normalisasiUsername(data.username) : usernameAwal
          const n = typeof data.nama === 'string' && data.nama.trim() ? data.nama.trim() : namaAwal
          sesi = { uid: user.uid, username: u || usernameAwal, nama: n }
        }
      } catch {
        // Pakai profil dari Firebase Auth bila pembacaan dokumen users gagal.
      }

      if (!aktif) return
      setAkun(sesi)
      setSiap(true)
    })

    return () => {
      aktif = false
      unsubscribe()
    }
  }, [])

  const masukAnggota = useCallback((nama: string) => {
    if (firebaseAktif) return
    const namaBersih = nama.trim()
    const username = normalisasiUsername(namaBersih) || 'anggota'
    const sesi: Akun = { username, nama: namaBersih || username }
    simpanSesi(sesi)
    setAkun(sesi)
  }, [])

  const masukAkun = useCallback(async (input: { username: string; sandi: string }): Promise<HasilAuth> => {
    const username = normalisasiUsername(input.username)
    if (!username) return { ok: false, pesan: 'Masukkan username terlebih dahulu.' }
    if (!input.sandi) return { ok: false, pesan: 'Masukkan kata sandi terlebih dahulu.' }

    if (firebaseAktif && firebaseAuth) {
      try {
        await signInWithEmailAndPassword(firebaseAuth, emailDariUsername(username), input.sandi)
        return { ok: true }
      } catch (err) {
        return { ok: false, pesan: pesanErrorFirebase(err) }
      }
    }

    const daftar = muatDaftarAkun()
    const cocok = daftar.find((item) => item.username === username)
    if (!cocok) return { ok: false, pesan: `Akun @${username} belum terdaftar.` }
    if (cocok.sandi !== input.sandi) return { ok: false, pesan: 'Kata sandi tidak cocok.' }

    const sesi: Akun = { username: cocok.username, nama: cocok.nama }
    simpanSesi(sesi)
    setAkun(sesi)
    return { ok: true }
  }, [])

  const daftarAkun = useCallback(
    async (input: { username: string; nama: string; sandi: string }): Promise<HasilAuth> => {
      const username = normalisasiUsername(input.username)
      const nama = input.nama.trim() || username
      if (username.length < 3) {
        return { ok: false, pesan: 'Username minimal 3 karakter (huruf kecil, angka, garis bawah).' }
      }

      if (firebaseAktif && firebaseAuth && firebaseDb) {
        if (input.sandi.length < 6) {
          return { ok: false, pesan: 'Kata sandi minimal 6 karakter.' }
        }
        try {
          const cred = await createUserWithEmailAndPassword(
            firebaseAuth,
            emailDariUsername(username),
            input.sandi,
          )
          await updateProfile(cred.user, { displayName: nama })
          await setDoc(doc(firebaseDb, 'users', cred.user.uid), {
            uid: cred.user.uid,
            username,
            nama,
            dibuat: Date.now(),
          })
          setAkun({ uid: cred.user.uid, username, nama })
          return { ok: true }
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : ''
          if (code === 'auth/email-already-in-use') {
            return { ok: false, pesan: `Username @${username} sudah dipakai.` }
          }
          return { ok: false, pesan: pesanErrorFirebase(err) }
        }
      }

      if (input.sandi.length < 4) {
        return { ok: false, pesan: 'Kata sandi minimal 4 karakter.' }
      }

      const daftar = muatDaftarAkun()
      if (daftar.some((item) => item.username === username)) {
        return { ok: false, pesan: `Username @${username} sudah dipakai.` }
      }

      const baru = { username, nama, sandi: input.sandi, dibuat: Date.now() }
      if (!simpanDaftarAkun([...daftar, baru])) {
        return { ok: false, pesan: 'Tidak bisa menyimpan akun di browser ini.' }
      }

      const sesi: Akun = { username, nama }
      simpanSesi(sesi)
      setAkun(sesi)
      return { ok: true }
    },
    [],
  )

  const masukDenganToken = useCallback(async (customToken: string): Promise<HasilAuth> => {
    if (!firebaseAktif || !firebaseAuth) {
      return { ok: false, pesan: 'Firebase Auth belum aktif.' }
    }
    try {
      await signInWithCustomToken(firebaseAuth, customToken)
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: pesanErrorFirebase(err) }
    }
  }, [])

  const keluar = useCallback(() => {
    if (firebaseAktif && firebaseAuth) {
      void signOut(firebaseAuth)
      return
    }
    hapusSesi()
    setAkun(null)
  }, [])

  const nilai = useMemo<PenggunaContextValue>(
    () => ({
      username: akun?.username ?? null,
      akun,
      isAdmin: adalahAdmin(akun),
      modeFirebase: firebaseAktif,
      siap,
      masukAnggota,
      masukAkun,
      daftarAkun,
      masukDenganToken,
      keluar,
    }),
    [akun, siap, masukAnggota, masukAkun, daftarAkun, masukDenganToken, keluar],
  )

  return createElement(PenggunaContext.Provider, { value: nilai }, children)
}

/**
 * Akun yang sedang login. Bisa dipakai di mana saja di dalam <PenggunaProvider>.
 */
export function usePengguna(): PenggunaContextValue {
  const ctx = useContext(PenggunaContext)
  if (!ctx) {
    throw new Error('usePengguna harus dipakai di dalam <PenggunaProvider>.')
  }
  return ctx
}
