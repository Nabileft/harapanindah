import { createContext, createElement, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  adalahAkun,
  hapusSesi,
  muatDaftarAkun,
  muatSesi,
  normalisasiUsername,
  simpanDaftarAkun,
  simpanSesi,
  type Akun,
} from './storage'

export { adalahAkun }
export type { Akun }

type HasilAuth = { ok: true } | { ok: false; pesan: string }

export type PenggunaContextValue = {
  /** Username akun yang sedang login, atau null kalau belum masuk. */
  username: string | null
  /** Detail akun aktif, atau null kalau belum masuk. */
  akun: Akun | null
  /** Masuk cepat sebagai salah satu anggota tongkrongan (tanpa sandi). */
  masukAnggota: (nama: string) => void
  /** Masuk memakai username & kata sandi akun lokal yang sudah terdaftar. */
  masukAkun: (input: { username: string; sandi: string }) => HasilAuth
  /** Daftar akun baru lalu langsung masuk. */
  daftarAkun: (input: { username: string; nama: string; sandi: string }) => HasilAuth
  /** Keluar dari sesi saat ini. */
  keluar: () => void
}

const PenggunaContext = createContext<PenggunaContextValue | null>(null)

/**
 * Provider akun lokal (disimpan di browser lewat localStorage).
 * Nanti saat Firebase Auth siap, cukup isi provider ini yang diganti.
 */
export function PenggunaProvider({ children }: { children: ReactNode }) {
  const [akun, setAkun] = useState<Akun | null>(() => muatSesi())

  const masukAnggota = useCallback((nama: string) => {
    const namaBersih = nama.trim()
    const username = normalisasiUsername(namaBersih) || 'anggota'
    const sesi: Akun = { username, nama: namaBersih || username }
    simpanSesi(sesi)
    setAkun(sesi)
  }, [])

  const masukAkun = useCallback((input: { username: string; sandi: string }): HasilAuth => {
    const username = normalisasiUsername(input.username)
    if (!username) return { ok: false, pesan: 'Masukkan username terlebih dahulu.' }
    if (!input.sandi) return { ok: false, pesan: 'Masukkan kata sandi terlebih dahulu.' }

    const daftar = muatDaftarAkun()
    const cocok = daftar.find((item) => item.username === username)
    if (!cocok) return { ok: false, pesan: `Akun @${username} belum terdaftar.` }
    if (cocok.sandi !== input.sandi) return { ok: false, pesan: 'Kata sandi tidak cocok.' }

    const sesi: Akun = { username: cocok.username, nama: cocok.nama }
    simpanSesi(sesi)
    setAkun(sesi)
    return { ok: true }
  }, [])

  const daftarAkun = useCallback((input: { username: string; nama: string; sandi: string }): HasilAuth => {
    const username = normalisasiUsername(input.username)
    const nama = input.nama.trim() || username
    if (username.length < 3) {
      return { ok: false, pesan: 'Username minimal 3 karakter (huruf kecil, angka, garis bawah).' }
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
  }, [])

  const keluar = useCallback(() => {
    hapusSesi()
    setAkun(null)
  }, [])

  const nilai = useMemo<PenggunaContextValue>(
    () => ({
      username: akun?.username ?? null,
      akun,
      masukAnggota,
      masukAkun,
      daftarAkun,
      keluar,
    }),
    [akun, masukAnggota, masukAkun, daftarAkun, keluar],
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
