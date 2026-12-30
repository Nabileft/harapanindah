import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { useCallback, useEffect, useRef, useState } from 'react'
import { normalisasiUsername, type Akun } from '../akun/storage'
import { rupiah } from '../langganan/format'
import { porsi } from '../langganan/periode'
import type { Langganan } from '../langganan/types'
import { bersihkanUndefined, firebaseAktif, firebaseAuth, firebaseDb } from '../../lib/firebase'
import { ambilMediaCloud, hapusMediaCloud, simpanMediaCloud } from '../../lib/mediaCloud'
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
  if (firebaseAktif) return []
  const tersimpan = muatKiriman()
  return tersimpan ?? contohKiriman()
}

function revokeEntry(entry?: MediaUrlEntry) {
  if (!entry) return
  if (entry.src.startsWith('blob:')) URL.revokeObjectURL(entry.src)
  if (entry.thumb && entry.thumb !== entry.src && entry.thumb.startsWith('blob:')) {
    URL.revokeObjectURL(entry.thumb)
  }
}

const idBayarLangganan = (langgananId: string, namaPembayar: string, periode: string) =>
  `bayar-${langgananId}-${normalisasiUsername(namaPembayar)}-${periode}`

const idBayarRab = (acaraId: string, itemId: string, pembayar: string) =>
  `rab-${acaraId}-${itemId}-${normalisasiUsername(pembayar)}`

/**
 * Sumber data microblog Thread:
 * - Mode Firebase: sinkron real-time ke koleksi `threads` (+ foto di `media` atau Cloudinary).
 * - Mode lokal: fallback ke localStorage + IndexedDB.
 */
export function useThread() {
  const [posts, setPosts] = useState<Kiriman[]>(dataAwal)
  const [mediaUrls, setMediaUrls] = useState<Record<string, MediaUrlEntry>>({})
  const [tersimpan, setTersimpan] = useState(true)
  const terakhir = useRef(posts)
  const urlMapRef = useRef<Record<string, MediaUrlEntry>>({})
  const fetchingRef = useRef(new Set<string>())

  useEffect(() => {
    if (firebaseAktif && firebaseDb) {
      let batal = false
      const q = query(collection(firebaseDb, 'threads'), orderBy('dibuat', 'desc'), limit(100))
      const unsubscribe = onSnapshot(
        q,
        (snap) => {
          if (batal) return
          const list: Kiriman[] = snap.docs.map((d) => {
            const data = d.data() as Partial<Kiriman>
            return {
              id: d.id,
              penulis:
                data.penulis && typeof data.penulis.username === 'string'
                  ? data.penulis
                  : { username: 'anggota', nama: 'Anggota' },
              isi: typeof data.isi === 'string' ? data.isi : '',
              dibuat: typeof data.dibuat === 'number' ? data.dibuat : Date.now(),
              disukaiOleh: Array.isArray(data.disukaiOleh) ? data.disukaiOleh : [],
              balasan: Array.isArray(data.balasan) ? data.balasan : [],
              ...(Array.isArray(data.media) && data.media.length > 0 ? { media: data.media } : {}),
              ...(data.aktivitas ? { aktivitas: data.aktivitas } : {}),
            }
          })
          terakhir.current = list
          setPosts(list)
          setTersimpan(true)

          // Isi URL media eksternal & ambil media Firestore yang belum di-cache.
          let adaTambahan = false
          const tambahan: Record<string, MediaUrlEntry> = {}
          const perluAmbil: string[] = []

          for (const post of list) {
            for (const m of post.media ?? []) {
              if (urlMapRef.current[m.id]) continue
              if (m.url) {
                tambahan[m.id] = { src: m.url, thumb: m.thumbUrl ?? m.url }
                adaTambahan = true
              } else if (!fetchingRef.current.has(m.id)) {
                fetchingRef.current.add(m.id)
                perluAmbil.push(m.id)
              }
            }
          }

          if (adaTambahan) {
            urlMapRef.current = { ...urlMapRef.current, ...tambahan }
            setMediaUrls({ ...urlMapRef.current })
          }

          for (const mediaId of perluAmbil) {
            void ambilMediaCloud(mediaId).then((entry) => {
              if (batal || !entry) return
              urlMapRef.current = { ...urlMapRef.current, [mediaId]: entry }
              setMediaUrls({ ...urlMapRef.current })
            })
          }
        },
        () => {
          setTersimpan(false)
        },
      )
      return () => {
        batal = true
        unsubscribe()
      }
    }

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

  const ubahLokal = useCallback((fn: (list: Kiriman[]) => Kiriman[]) => {
    const berikut = fn(terakhir.current)
    terakhir.current = berikut
    setPosts(berikut)
    if (!firebaseAktif) {
      setTersimpan(simpanKiriman(berikut))
    }
    return berikut
  }, [])

  const simpanPostCloud = useCallback(async (post: Kiriman) => {
    if (!firebaseAktif || !firebaseDb) return
    const ownerUid = firebaseAuth?.currentUser?.uid
    await setDoc(doc(firebaseDb, 'threads', post.id), bersihkanUndefined({ ...post, ownerUid }))
    setTersimpan(true)
  }, [])

  const kirim = useCallback(
    async (isi: string, penulis: Penulis, lampiran: MediaSiap[] = []): Promise<Kiriman | null> => {
      const bersih = isi.trim()
      if (!bersih && lampiran.length === 0) return null

      const mediaMeta: MediaMeta[] = []
      const newUrls: Record<string, MediaUrlEntry> = {}

      if (firebaseAktif && firebaseDb) {
        const ownerUid = firebaseAuth?.currentUser?.uid
        for (const item of lampiran) {
          const hasil = await simpanMediaCloud({
            id: item.id,
            jenis: item.jenis,
            blob: item.blob,
            thumb: item.thumb,
            ownerUid,
          })
          newUrls[item.id] = { src: hasil.src, thumb: hasil.thumb }
          mediaMeta.push({
            id: item.id,
            jenis: item.jenis,
            mime: item.mime,
            nama: item.nama,
            lebar: item.lebar,
            tinggi: item.tinggi,
            ...(hasil.eksternal ? { url: hasil.src, thumbUrl: hasil.thumb } : {}),
          })
        }
      } else {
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

      ubahLokal((list) => [baru, ...list])
      if (firebaseAktif && firebaseDb) {
        await simpanPostCloud(baru)
      }
      return baru
    },
    [ubahLokal, simpanPostCloud],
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
      const berikut = ubahLokal((list) =>
        list.map((post) =>
          post.id === kirimanId ? { ...post, balasan: [...post.balasan, balasanBaru] } : post,
        ),
      )
      if (firebaseAktif && firebaseDb) {
        const target = berikut.find((p) => p.id === kirimanId)
        if (target) {
          void updateDoc(doc(firebaseDb, 'threads', kirimanId), {
            balasan: bersihkanUndefined(target.balasan),
          }).catch(() => setTersimpan(false))
        }
      }
    },
    [ubahLokal],
  )

  const suka = useCallback(
    (kirimanId: string, username: string) => {
      const berikut = ubahLokal((list) =>
        list.map((post) => {
          if (post.id !== kirimanId) return post
          const sudah = post.disukaiOleh.includes(username)
          const disukaiOleh = sudah
            ? post.disukaiOleh.filter((u) => u !== username)
            : [...post.disukaiOleh, username]
          return { ...post, disukaiOleh }
        }),
      )
      if (firebaseAktif && firebaseDb) {
        const target = berikut.find((p) => p.id === kirimanId)
        if (target) {
          void updateDoc(doc(firebaseDb, 'threads', kirimanId), {
            disukaiOleh: target.disukaiOleh,
          }).catch(() => setTersimpan(false))
        }
      }
    },
    [ubahLokal],
  )

  const hapus = useCallback(
    (kirimanId: string) => {
      const target = terakhir.current.find((post) => post.id === kirimanId)
      if (target?.media && target.media.length > 0) {
        const nextMap = { ...urlMapRef.current }
        for (const m of target.media) {
          revokeEntry(nextMap[m.id])
          delete nextMap[m.id]
          if (firebaseAktif && firebaseDb) {
            if (!m.url) void hapusMediaCloud(m.id)
          } else {
            void deleteThreadMedia(m.id).catch(() => {})
          }
        }
        urlMapRef.current = nextMap
        setMediaUrls(nextMap)
      }
      ubahLokal((list) => list.filter((post) => post.id !== kirimanId))
      if (firebaseAktif && firebaseDb) {
        void deleteDoc(doc(firebaseDb, 'threads', kirimanId)).catch(() => setTersimpan(false))
      }
    },
    [ubahLokal],
  )

  const hapusBalasan = useCallback(
    (kirimanId: string, balasanId: string) => {
      const berikut = ubahLokal((list) =>
        list.map((post) =>
          post.id === kirimanId
            ? { ...post, balasan: post.balasan.filter((b) => b.id !== balasanId) }
            : post,
        ),
      )
      if (firebaseAktif && firebaseDb) {
        const target = berikut.find((p) => p.id === kirimanId)
        if (target) {
          void updateDoc(doc(firebaseDb, 'threads', kirimanId), {
            balasan: bersihkanUndefined(target.balasan),
          }).catch(() => setTersimpan(false))
        }
      }
    },
    [ubahLokal],
  )

  const catatKenangan = useCallback(
    (memory: Memory, akun: Akun | null) => {
      const penulis: Penulis = akun
        ? { username: akun.username, nama: akun.nama }
        : { username: 'harapanindah', nama: 'Harapan Indah' }
      const lokasi = memory.kota ? ` di ${memory.kota}` : ''
      const barisCerita = memory.cerita ? `\n\n${memory.cerita}` : ''
      const jumlahFoto = memory.foto.length
      const isi =
        jumlahFoto > 0
          ? `Baru kirim ${jumlahFoto} foto kenangan "${memory.judul}"${lokasi}.${barisCerita}`
          : `Baru menambah kenangan "${memory.judul}"${lokasi}.${barisCerita}`

      const baru: Kiriman = {
        id: `kenangan-${memory.id}`,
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
      ubahLokal((list) => [baru, ...list])
      if (firebaseAktif && firebaseDb) {
        void simpanPostCloud(baru).catch(() => setTersimpan(false))
      }
    },
    [ubahLokal, simpanPostCloud],
  )

  const catatBayar = useCallback(
    (item: Langganan, namaPembayar: string, periode: string) => {
      const { perOrang } = porsi(item)
      const docId = idBayarLangganan(item.id, namaPembayar, periode)
      const baru: Kiriman = {
        id: docId,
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
      ubahLokal((list) => [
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
      if (firebaseAktif && firebaseDb) {
        void simpanPostCloud(baru).catch(() => setTersimpan(false))
      }
    },
    [ubahLokal, simpanPostCloud],
  )

  const hapusCatatanBayar = useCallback(
    (langgananId: string, namaPembayar: string, periode: string) => {
      ubahLokal((list) =>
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
      if (firebaseAktif && firebaseDb) {
        const docId = idBayarLangganan(langgananId, namaPembayar, periode)
        void deleteDoc(doc(firebaseDb, 'threads', docId)).catch(() => setTersimpan(false))
      }
    },
    [ubahLokal],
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
      const docId = idBayarRab(input.acaraId, input.itemId, input.pembayar)
      const baru: Kiriman = {
        id: docId,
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
      ubahLokal((list) => [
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
      if (firebaseAktif && firebaseDb) {
        void simpanPostCloud(baru).catch(() => setTersimpan(false))
      }
    },
    [ubahLokal, simpanPostCloud],
  )

  const hapusCatatanBayarRab = useCallback(
    (acaraId: string, itemId: string, pembayar: string) => {
      ubahLokal((list) =>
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
      if (firebaseAktif && firebaseDb) {
        const docId = idBayarRab(acaraId, itemId, pembayar)
        void deleteDoc(doc(firebaseDb, 'threads', docId)).catch(() => setTersimpan(false))
      }
    },
    [ubahLokal],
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
