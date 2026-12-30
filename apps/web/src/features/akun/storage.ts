export type Akun = {
  /** UID Firebase Auth bila mode Firebase aktif. */
  uid?: string
  /** Username unik (huruf kecil, angka, garis bawah). */
  username: string
  /** Nama tampilan di profil dan kiriman Thread. */
  nama: string
}

export type AkunTersimpan = Akun & {
  sandi: string
  dibuat: number
}

const KUNCI_SESI = 'tongkrongan:sesi:v1'
const KUNCI_AKUN = 'tongkrongan:akun:v1'

/** Mengubah teks bebas menjadi username aman (huruf kecil, angka, garis bawah, maks. 24 karakter). */
export function normalisasiUsername(nilai: string): string {
  return nilai
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24)
}

export const ADMIN_USERNAME = 'admin'

/** Mengecek apakah akun yang sedang masuk adalah admin penuh. */
export function adalahAdmin(akun: Akun | null): boolean {
  return akun?.username === ADMIN_USERNAME
}

/** Mengecek apakah nama anggota atau username milik akun yang sedang login. */
export function adalahAkun(akun: Akun | null, namaAtauUsername?: string | null): boolean {
  if (!akun || !namaAtauUsername) return false
  const bersih = namaAtauUsername.trim()
  if (!bersih) return false
  return (
    normalisasiUsername(bersih) === akun.username ||
    bersih.toLowerCase() === akun.nama.trim().toLowerCase()
  )
}

/** Admin boleh mengelola semua data; akun biasa hanya miliknya sendiri. */
export function bisaKelolaData(akun: Akun | null, namaAtauUsername?: string | null): boolean {
  return adalahAdmin(akun) || adalahAkun(akun, namaAtauUsername)
}

export function muatSesi(): Akun | null {
  try {
    const raw = window.localStorage.getItem(KUNCI_SESI)
    if (!raw) return null
    const data = JSON.parse(raw) as Partial<Akun>
    if (typeof data?.username !== 'string' || typeof data?.nama !== 'string') return null
    const username = normalisasiUsername(data.username)
    if (!username) return null
    return { username, nama: data.nama.trim() || username }
  } catch {
    return null
  }
}

export function simpanSesi(akun: Akun): boolean {
  try {
    window.localStorage.setItem(KUNCI_SESI, JSON.stringify(akun))
    return true
  } catch {
    return false
  }
}

export function hapusSesi(): void {
  try {
    window.localStorage.removeItem(KUNCI_SESI)
  } catch {
    // Abaikan kalau browser menolak akses storage.
  }
}

export function muatDaftarAkun(): AkunTersimpan[] {
  try {
    const raw = window.localStorage.getItem(KUNCI_AKUN)
    if (!raw) return []
    const data = JSON.parse(raw)
    return Array.isArray(data) ? (data as AkunTersimpan[]) : []
  } catch {
    return []
  }
}

export function simpanDaftarAkun(daftar: AkunTersimpan[]): boolean {
  try {
    window.localStorage.setItem(KUNCI_AKUN, JSON.stringify(daftar))
    return true
  } catch {
    return false
  }
}
