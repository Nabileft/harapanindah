import { collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, updateDoc } from 'firebase/firestore'
import { useCallback, useEffect, useRef, useState } from 'react'
import { bersihkanUndefined, firebaseAktif, firebaseAuth, firebaseDb } from '../../lib/firebase'
import { contohLangganan } from './data/contoh'
import { muatLangganan, muatLanggananLama, simpanLangganan } from './storage'
import type { Langganan, Siklus } from './types'

export type LanggananBaru = {
  layanan: string
  warna: string
  harga: number
  siklus: Siklus
  tanggal: number
  mulai: string
  pemilik: string
  anggota: string[]
}

const idBaru = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** Yang tersimpan, atau (saat pertama dibuka) contoh Apple Music + langganan asli dari versi sebelumnya. */
function dataAwal(): Langganan[] {
  if (firebaseAktif) return []
  const tersimpan = muatLangganan()
  if (tersimpan) return tersimpan
  const asli = (muatLanggananLama() ?? []).filter((item) => !item.contoh)
  const contoh = contohLangganan().filter((c) => !asli.some((item) => item.layanan === c.layanan))
  return [...contoh, ...asli]
}

/** Data langganan: real-time Cloud Firestore bila Firebase aktif, fallback localStorage bila belum. */
export function useLangganan() {
  const [items, setItems] = useState<Langganan[]>(dataAwal)
  const [tersimpan, setTersimpan] = useState(true)
  const terakhir = useRef(items)

  useEffect(() => {
    if (!firebaseAktif || !firebaseDb) return
    const q = query(collection(firebaseDb, 'langganan'), orderBy('dibuat', 'desc'))
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: Langganan[] = snap.docs.map((d) => {
          const data = d.data() as Partial<Langganan>
          return {
            id: d.id,
            layanan: typeof data.layanan === 'string' ? data.layanan : 'Langganan',
            warna: typeof data.warna === 'string' ? data.warna : '#0a0a0a',
            harga: typeof data.harga === 'number' ? data.harga : 0,
            siklus: (data.siklus === 3 || data.siklus === 12 ? data.siklus : 1) as Siklus,
            tanggal: typeof data.tanggal === 'number' ? data.tanggal : 1,
            mulai: typeof data.mulai === 'string' ? data.mulai : '2026-01',
            pemilik: typeof data.pemilik === 'string' ? data.pemilik : '',
            anggota: Array.isArray(data.anggota) ? data.anggota : [],
            lunas: data.lunas && typeof data.lunas === 'object' ? data.lunas : {},
            dibuat: typeof data.dibuat === 'number' ? data.dibuat : Date.now(),
          }
        })
        terakhir.current = list
        setItems(list)
        setTersimpan(true)
      },
      () => {
        setTersimpan(false)
      },
    )
    return () => unsubscribe()
  }, [])

  const ubahLokal = useCallback((fn: (list: Langganan[]) => Langganan[]) => {
    const berikut = fn(terakhir.current)
    terakhir.current = berikut
    setItems(berikut)
    if (!firebaseAktif) {
      setTersimpan(simpanLangganan(berikut))
    }
    return berikut
  }, [])

  const tambah = useCallback(
    (input: LanggananBaru) => {
      const item: Langganan = { ...input, id: idBaru(), lunas: {}, dibuat: Date.now() }
      ubahLokal((list) => [item, ...list])

      if (firebaseAktif && firebaseDb) {
        const ownerUid = firebaseAuth?.currentUser?.uid
        void setDoc(
          doc(firebaseDb, 'langganan', item.id),
          bersihkanUndefined({ ...item, ownerUid }),
        )
          .then(() => setTersimpan(true))
          .catch(() => setTersimpan(false))
      }
      return item
    },
    [ubahLokal],
  )

  const hapus = useCallback(
    (id: string) => {
      ubahLokal((list) => list.filter((item) => item.id !== id))
      if (firebaseAktif && firebaseDb) {
        void deleteDoc(doc(firebaseDb, 'langganan', id))
          .then(() => setTersimpan(true))
          .catch(() => setTersimpan(false))
      }
    },
    [ubahLokal],
  )

  /** Tandai / batalkan "sudah bayar" untuk satu anggota di periode tertentu. */
  const tandaiBayar = useCallback(
    (id: string, nama: string, kunci: string) => {
      const berikut = ubahLokal((list) =>
        list.map((item) => {
          if (item.id !== id) return item
          const sekarang = item.lunas[kunci] ?? []
          const next = sekarang.includes(nama)
            ? sekarang.filter((n) => n !== nama)
            : [...sekarang, nama]
          return { ...item, lunas: { ...item.lunas, [kunci]: next } }
        }),
      )
      if (firebaseAktif && firebaseDb) {
        const target = berikut.find((item) => item.id === id)
        if (target) {
          void updateDoc(doc(firebaseDb, 'langganan', id), {
            lunas: bersihkanUndefined(target.lunas),
          })
            .then(() => setTersimpan(true))
            .catch(() => setTersimpan(false))
        }
      }
    },
    [ubahLokal],
  )

  return { items, tambah, hapus, tandaiBayar, tersimpan }
}

export type LanggananStore = ReturnType<typeof useLangganan>
