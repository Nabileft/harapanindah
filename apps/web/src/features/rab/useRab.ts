import { collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, updateDoc } from 'firebase/firestore'
import { useCallback, useEffect, useRef, useState } from 'react'
import { bersihkanUndefined, firebaseAktif, firebaseAuth, firebaseDb } from '../../lib/firebase'
import { contohRab } from './data/contoh'
import { muatRab, simpanRab } from './storage'
import type { AcaraRab, PengeluaranRab } from './types'

export type InputAcaraBaru = {
  nama: string
  tanggal?: string
  dibuatOleh?: string
}

export type InputPengeluaranBaru = {
  judul: string
  nominal: number
  ditalangiOleh: string
  peserta: string[]
}

const idBaru = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `rab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

function dataAwal(): AcaraRab[] {
  if (firebaseAktif) return []
  return muatRab() ?? contohRab()
}

/**
 * Sumber data Dana Talang (split bill tongkrongan).
 * Otomatis tersinkron real-time ke Cloud Firestore bila Firebase aktif,
 * dengan fallback localStorage bila env belum terisi.
 */
export function useRab() {
  const [acara, setAcara] = useState<AcaraRab[]>(dataAwal)
  const [tersimpan, setTersimpan] = useState(true)
  const terakhir = useRef(acara)

  useEffect(() => {
    if (!firebaseAktif || !firebaseDb) return
    const q = query(collection(firebaseDb, 'dana_talang'), orderBy('dibuat', 'desc'))
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: AcaraRab[] = snap.docs.map((d) => {
          const data = d.data() as Partial<AcaraRab>
          return {
            id: d.id,
            nama: typeof data.nama === 'string' ? data.nama : 'Acara',
            tanggal: typeof data.tanggal === 'string' ? data.tanggal : undefined,
            pengeluaran: Array.isArray(data.pengeluaran) ? data.pengeluaran : [],
            dibuatOleh: typeof data.dibuatOleh === 'string' ? data.dibuatOleh : undefined,
            dibuat: typeof data.dibuat === 'number' ? data.dibuat : Date.now(),
          }
        })
        terakhir.current = list
        setAcara(list)
        setTersimpan(true)
      },
      () => {
        setTersimpan(false)
      },
    )
    return () => unsubscribe()
  }, [])

  const ubahLokal = useCallback((fn: (list: AcaraRab[]) => AcaraRab[]) => {
    const berikut = fn(terakhir.current)
    terakhir.current = berikut
    setAcara(berikut)
    if (!firebaseAktif) {
      setTersimpan(simpanRab(berikut))
    }
    return berikut
  }, [])

  const simpanPengeluaranCloud = useCallback((acaraId: string, pengeluaran: PengeluaranRab[]) => {
    if (!firebaseAktif || !firebaseDb) return
    void updateDoc(doc(firebaseDb, 'dana_talang', acaraId), {
      pengeluaran: bersihkanUndefined(pengeluaran),
    })
      .then(() => setTersimpan(true))
      .catch(() => setTersimpan(false))
  }, [])

  const tambahAcara = useCallback(
    (input: InputAcaraBaru): AcaraRab => {
      const baru: AcaraRab = {
        id: idBaru(),
        nama: input.nama.trim(),
        tanggal: input.tanggal || undefined,
        pengeluaran: [],
        dibuatOleh: input.dibuatOleh,
        dibuat: Date.now(),
      }
      ubahLokal((list) => [baru, ...list])

      if (firebaseAktif && firebaseDb) {
        const ownerUid = firebaseAuth?.currentUser?.uid
        void setDoc(
          doc(firebaseDb, 'dana_talang', baru.id),
          bersihkanUndefined({ ...baru, ownerUid }),
        )
          .then(() => setTersimpan(true))
          .catch(() => setTersimpan(false))
      }
      return baru
    },
    [ubahLokal],
  )

  const hapusAcara = useCallback(
    (acaraId: string) => {
      ubahLokal((list) => list.filter((item) => item.id !== acaraId))
      if (firebaseAktif && firebaseDb) {
        void deleteDoc(doc(firebaseDb, 'dana_talang', acaraId))
          .then(() => setTersimpan(true))
          .catch(() => setTersimpan(false))
      }
    },
    [ubahLokal],
  )

  const tambahPengeluaran = useCallback(
    (acaraId: string, input: InputPengeluaranBaru): PengeluaranRab => {
      const pesertaBersih = input.peserta.includes(input.ditalangiOleh)
        ? input.peserta
        : [input.ditalangiOleh, ...input.peserta]
      const baru: PengeluaranRab = {
        id: idBaru(),
        judul: input.judul.trim(),
        nominal: input.nominal,
        ditalangiOleh: input.ditalangiOleh,
        peserta: pesertaBersih,
        lunas: [],
        dibuat: Date.now(),
      }
      const berikut = ubahLokal((list) =>
        list.map((ev) =>
          ev.id === acaraId ? { ...ev, pengeluaran: [baru, ...ev.pengeluaran] } : ev,
        ),
      )
      const target = berikut.find((ev) => ev.id === acaraId)
      if (target) simpanPengeluaranCloud(acaraId, target.pengeluaran)
      return baru
    },
    [ubahLokal, simpanPengeluaranCloud],
  )

  const hapusPengeluaran = useCallback(
    (acaraId: string, itemId: string) => {
      const berikut = ubahLokal((list) =>
        list.map((ev) =>
          ev.id === acaraId
            ? { ...ev, pengeluaran: ev.pengeluaran.filter((it) => it.id !== itemId) }
            : ev,
        ),
      )
      const target = berikut.find((ev) => ev.id === acaraId)
      if (target) simpanPengeluaranCloud(acaraId, target.pengeluaran)
    },
    [ubahLokal, simpanPengeluaranCloud],
  )

  const tandaiLunas = useCallback(
    (acaraId: string, itemId: string, nama: string) => {
      const berikut = ubahLokal((list) =>
        list.map((ev) => {
          if (ev.id !== acaraId) return ev
          return {
            ...ev,
            pengeluaran: ev.pengeluaran.map((it) => {
              if (it.id !== itemId || it.ditalangiOleh === nama) return it
              const sudah = it.lunas.includes(nama)
              const lunas = sudah ? it.lunas.filter((n) => n !== nama) : [...it.lunas, nama]
              return { ...it, lunas }
            }),
          }
        }),
      )
      const target = berikut.find((ev) => ev.id === acaraId)
      if (target) simpanPengeluaranCloud(acaraId, target.pengeluaran)
    },
    [ubahLokal, simpanPengeluaranCloud],
  )

  const lunasiPasangan = useCallback(
    (acaraId: string, dari: string, ke: string) => {
      const berikut = ubahLokal((list) =>
        list.map((ev) => {
          if (ev.id !== acaraId) return ev
          return {
            ...ev,
            pengeluaran: ev.pengeluaran.map((it) => {
              if (it.ditalangiOleh !== ke || !it.peserta.includes(dari) || it.lunas.includes(dari)) {
                return it
              }
              return { ...it, lunas: [...it.lunas, dari] }
            }),
          }
        }),
      )
      const target = berikut.find((ev) => ev.id === acaraId)
      if (target) simpanPengeluaranCloud(acaraId, target.pengeluaran)
    },
    [ubahLokal, simpanPengeluaranCloud],
  )

  return {
    acara,
    tersimpan,
    tambahAcara,
    hapusAcara,
    tambahPengeluaran,
    hapusPengeluaran,
    tandaiLunas,
    lunasiPasangan,
  }
}

export type RabStore = ReturnType<typeof useRab>
