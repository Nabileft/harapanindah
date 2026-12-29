import { useCallback, useRef, useState } from 'react'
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
  return muatRab() ?? contohRab()
}

/**
 * Sumber data RAB (talangan & split bill tongkrongan).
 * Sementara disimpan di localStorage browser; saat Firebase siap, cukup isi hook ini yang diganti.
 */
export function useRab() {
  const [acara, setAcara] = useState<AcaraRab[]>(dataAwal)
  const [tersimpan, setTersimpan] = useState(true)
  const terakhir = useRef(acara)

  const ubah = useCallback((fn: (list: AcaraRab[]) => AcaraRab[]) => {
    const berikut = fn(terakhir.current)
    terakhir.current = berikut
    setAcara(berikut)
    setTersimpan(simpanRab(berikut))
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
      ubah((list) => [baru, ...list])
      return baru
    },
    [ubah],
  )

  const hapusAcara = useCallback(
    (acaraId: string) => {
      ubah((list) => list.filter((item) => item.id !== acaraId))
    },
    [ubah],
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
      ubah((list) =>
        list.map((ev) =>
          ev.id === acaraId ? { ...ev, pengeluaran: [baru, ...ev.pengeluaran] } : ev,
        ),
      )
      return baru
    },
    [ubah],
  )

  const hapusPengeluaran = useCallback(
    (acaraId: string, itemId: string) => {
      ubah((list) =>
        list.map((ev) =>
          ev.id === acaraId
            ? { ...ev, pengeluaran: ev.pengeluaran.filter((it) => it.id !== itemId) }
            : ev,
        ),
      )
    },
    [ubah],
  )

  const tandaiLunas = useCallback(
    (acaraId: string, itemId: string, nama: string) => {
      ubah((list) =>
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
    },
    [ubah],
  )

  const lunasiPasangan = useCallback(
    (acaraId: string, dari: string, ke: string) => {
      ubah((list) =>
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
    },
    [ubah],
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
