import { useCallback, useEffect, useRef, useState } from 'react'
import { normalisasiUsername, type Akun } from '../akun/storage'
import { rupiah } from '../langganan/format'
import { porsi } from '../langganan/periode'
import type { Langganan } from '../langganan/types'
import type { Memory } from '../peta/types'
import { contohKiriman } from './data/contoh'
import {
  deleteThreadMedia,
  listThreadMedia,
  saveThreadMedia,
  type MediaSiap,
} from './mediaStorage'
import { muatKiriman, simpanKiriman } from './storage'
import type { Balasan, Kiriman, MediaMeta, Penulis } from './types'

export type MediaUrlEntry = { src: string; thumb?: string }

const idBaru = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

function dataAwal(): Kiriman[] {
  const tersimpan = muatKiriman()
  return tersimpan ?? contohKiriman()
}

function revokeEntry(entry?: MediaUrlEntry) {
  if (!entry) return
  URL.revokeObjectURL(entry.src)
  if (entry.thumb && entry.thumb !== entry.src) {
    URL.revokeObjectURL(entry.thumb)
  }
}

/**
 * Sumber data microblog Thread. Sementara metadata disimpan di localStorage
 * dan file foto/video disimpan di IndexedDB browser; saat Firebase sudah siap,
 * cukup isi hook ini yang diganti.
 */
export function useThread() {
  const [posts, setPosts] = useState<Kiriman[]>(dataAwal)
  const [mediaUrls, setMediaUrls] = useState<Record<string, MediaUrlEntry>>({})
  const [tersimpan, setTersimpan] = useState(true)
  const terakhir = useRef(posts)
  const urlMapRef = useRef<Record<string, MediaUrlEntry>>({})

  useEffect(() => {
    let batal = false
    const loaded: Record<string, MediaUrlEntry> = {}

    listThreadMedia()
      .then((items) => {
        if (batal) return
        for (const item of items) {
          loaded[item.id] = {
            src: URL.createObjectURL(item.blob),
            thumb: item.thumb ? URL.createObjectURL(item.thumb) : undefined,
          }
        }
        urlMapRef.current = { ...urlMapRef.current, ...loaded }
        setMediaUrls({ ...urlMapRef.current })
      })
      .catch(() => {
        // Biarkan kosong bila IndexedDB tidak tersedia.
      })

    return () => {
      batal = true
      for (const entry of Object.values(urlMapRef.current)) {
        revokeEntry(entry)
      }
      urlMapRef.current = {}
    }
  }, [])

  const ubah = useCallback((fn: (list: Kiriman[]) => Kiriman[]) => {
    const berikut = fn(terakhir.current)
    terakhir.current = berikut
    setPosts(berikut)
    setTersimpan(simpanKiriman(berikut))
  }, [])

  const kirim = useCallback(
    async (isi: string, penulis: Penulis, lampiran: MediaSiap[] = []): Promise<Kiriman | null> => {
      const bersih = isi.trim()
      if (!bersih && lampiran.length === 0) return null

      const mediaMeta: MediaMeta[] = []
      const newUrls: Record<string, MediaUrlEntry> = {}

      for (const item of lampiran) {
        await saveThreadMedia({
          id: item.id,
          jenis: item.jenis,
          blob: item.blob,
          thumb: item.thumb,
        })
        newUrls[item.id] = {
          src: URL.createObjectURL(item.blob),
          thumb: item.thumb ? URL.createObjectURL(item.thumb) : undefined,
        }
        mediaMeta.push({
          id: item.id,
          jenis: item.jenis,
          mime: item.mime,
          nama: item.nama,
          lebar: item.lebar,
          tinggi: item.tinggi,
        })
      }

      if (Object.keys(newUrls).length > 0) {
        urlMapRef.current = { ...urlMapRef.current, ...newUrls }
        setMediaUrls({ ...urlMapRef.current })
      }

      const baru: Kiriman = {
        id: idBaru(),
        penulis,
        isi: bersih,
        dibuat: Date.now(),
        disukaiOleh: [],
        balasan: [],
        ...(mediaMeta.length > 0 ? { media: mediaMeta } : {}),
      }
      ubah((list) => [baru, ...list])
      return baru
    },
    [ubah],
  )

  const balas = useCallback(
    (kirimanId: string, isi: string, penulis: Penulis) => {
      const bersih = isi.trim()
      if (!bersih) return
      const balasanBaru: Balasan = {
        id: idBaru(),
        penulis,
        isi: bersih,
        dibuat: Date.now(),
      }
      ubah((list) =>
        list.map((post) =>
          post.id === kirimanId ? { ...post, balasan: [...post.balasan, balasanBaru] } : post,
        ),
      )
    },
    [ubah],
  )

  const suka = useCallback(
    (kirimanId: string, username: string) => {
      ubah((list) =>
        list.map((post) => {
          if (post.id !== kirimanId) return post
          const sudah = post.disukaiOleh.includes(username)
          const disukaiOleh = sudah
            ? post.disukaiOleh.filter((u) => u !== username)
            : [...post.disukaiOleh, username]
          return { ...post, disukaiOleh }
        }),
      )
    },
    [ubah],
  )

  const hapus = useCallback(
    (kirimanId: string) => {
      const target = terakhir.current.find((post) => post.id === kirimanId)
      if (target?.media && target.media.length > 0) {
        const nextMap = { ...urlMapRef.current }
        for (const m of target.media) {
          revokeEntry(nextMap[m.id])
          delete nextMap[m.id]
          void deleteThreadMedia(m.id).catch(() => {})
        }
        urlMapRef.current = nextMap
        setMediaUrls(nextMap)
      }
      ubah((list) => list.filter((post) => post.id !== kirimanId))
    },
    [ubah],
  )

  const hapusBalasan = useCallback(
    (kirimanId: string, balasanId: string) => {
      ubah((list) =>
        list.map((post) =>
          post.id === kirimanId
            ? { ...post, balasan: post.balasan.filter((b) => b.id !== balasanId) }
            : post,
        ),
      )
    },
    [ubah],
  )

  const catatKenangan = useCallback(
    (memory: Memory, akun: Akun | null) => {
      const penulis: Penulis = akun ?? { username: 'harapanindah', nama: 'Harapan Indah' }
      const lokasi = memory.kota ? ` di ${memory.kota}` : ''
      const barisCerita = memory.cerita ? `\n\n${memory.cerita}` : ''
      const jumlahFoto = memory.foto.length
      const isi =
        jumlahFoto > 0
          ? `Baru kirim ${jumlahFoto} foto kenangan "${memory.judul}"${lokasi}.${barisCerita}`
          : `Baru menambah kenangan "${memory.judul}"${lokasi}.${barisCerita}`

      const baru: Kiriman = {
        id: idBaru(),
        penulis,
        isi,
        dibuat: Date.now(),
        disukaiOleh: [],
        balasan: [],
        aktivitas: {
          jenis: 'kenangan',
          memoryId: memory.id,
          judul: memory.judul,
          kota: memory.kota,
          jumlahFoto,
        },
      }
      ubah((list) => [baru, ...list])
    },
    [ubah],
  )

  const catatBayar = useCallback(
    (item: Langganan, namaPembayar: string, periode: string) => {
      const { perOrang } = porsi(item)
      const baru: Kiriman = {
        id: idBaru(),
        penulis: {
          username: normalisasiUsername(namaPembayar) || 'anggota',
          nama: namaPembayar,
        },
        isi: `Sudah bayar patungan ${item.layanan} (${rupiah(perOrang)}) ke ${item.pemilik}.`,
        dibuat: Date.now(),
        disukaiOleh: [],
        balasan: [],
        aktivitas: {
          jenis: 'bayar',
          langgananId: item.id,
          layanan: item.layanan,
          warna: item.warna,
          perOrang,
          pemilik: item.pemilik,
          periode,
          pembayar: namaPembayar,
        },
      }
      ubah((list) => [
        baru,
        ...list.filter(
          (post) =>
            !(
              post.aktivitas?.jenis === 'bayar' &&
              post.aktivitas.langgananId === item.id &&
              post.aktivitas.pembayar === namaPembayar &&
              post.aktivitas.periode === periode
            ),
        ),
      ])
    },
    [ubah],
  )

  const hapusCatatanBayar = useCallback(
    (langgananId: string, namaPembayar: string, periode: string) => {
      ubah((list) =>
        list.filter(
          (post) =>
            !(
              post.aktivitas?.jenis === 'bayar' &&
              post.aktivitas.langgananId === langgananId &&
              post.aktivitas.pembayar === namaPembayar &&
              post.aktivitas.periode === periode
            ),
        ),
      )
    },
    [ubah],
  )

  const catatBayarRab = useCallback(
    (input: {
      acaraId: string
      itemId: string
      acara: string
      judul: string
      perOrang: number
      penerima: string
      pembayar: string
    }) => {
      const baru: Kiriman = {
        id: idBaru(),
        penulis: {
          username: normalisasiUsername(input.pembayar) || 'anggota',
          nama: input.pembayar,
        },
        isi: `Sudah ganti patungan "${input.judul}" (${input.acara}) sebesar ${rupiah(input.perOrang)} ke ${input.penerima}.`,
        dibuat: Date.now(),
        disukaiOleh: [],
        balasan: [],
        aktivitas: {
          jenis: 'rab',
          acaraId: input.acaraId,
          itemId: input.itemId,
          acara: input.acara,
          judul: input.judul,
          perOrang: input.perOrang,
          penerima: input.penerima,
          pembayar: input.pembayar,
        },
      }
      ubah((list) => [
        baru,
        ...list.filter(
          (post) =>
            !(
              post.aktivitas?.jenis === 'rab' &&
              post.aktivitas.acaraId === input.acaraId &&
              post.aktivitas.itemId === input.itemId &&
              post.aktivitas.pembayar === input.pembayar
            ),
        ),
      ])
    },
    [ubah],
  )

  const hapusCatatanBayarRab = useCallback(
    (acaraId: string, itemId: string, pembayar: string) => {
      ubah((list) =>
        list.filter(
          (post) =>
            !(
              post.aktivitas?.jenis === 'rab' &&
              post.aktivitas.acaraId === acaraId &&
              post.aktivitas.itemId === itemId &&
              post.aktivitas.pembayar === pembayar
            ),
        ),
      )
    },
    [ubah],
  )

  return {
    posts,
    mediaUrls,
    tersimpan,
    kirim,
    balas,
    suka,
    hapus,
    hapusBalasan,
    catatKenangan,
    catatBayar,
    hapusCatatanBayar,
    catatBayarRab,
    hapusCatatanBayarRab,
  }
}

export type ThreadStore = ReturnType<typeof useThread>
