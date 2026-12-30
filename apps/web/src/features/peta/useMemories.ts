import { collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { bersihkanUndefined, firebaseAktif, firebaseAuth, firebaseDb } from '../../lib/firebase'
import { ambilMediaCloud, hapusMediaCloud, simpanMediaCloud } from '../../lib/mediaCloud'
import { contohKenangan } from './data/contoh'
import { byNewest } from './format'
import { cityFor } from './geocode'
import type { PreparedPhoto } from './photos'
import { deleteStoredMemory, listStoredMemories, saveStoredMemory, type StoredMemory } from './storage'
import type { Memory, Spot } from './types'

export type NewMemory = {
  judul: string
  tanggal?: string
  cerita?: string
  kota?: string
  spot: Spot
  photos: PreparedPhoto[]
  dibuatOleh?: { username: string; nama: string }
}

type CloudPhotoMeta = {
  id: string
  thumb: string
  url?: string
  width: number
  height: number
}

type CloudMemoryDoc = {
  judul?: string
  tanggal?: string
  cerita?: string
  kota?: string
  lat?: number
  lng?: number
  foto?: CloudPhotoMeta[]
  dibuat?: number
  dibuatOleh?: { username: string; nama: string }
}

const newId = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** Mengubah data dari IndexedDB jadi Memory dengan URL foto yang bisa dipakai <img>. */
function fromStored(stored: StoredMemory, urls: Map<string, string[]>): Memory {
  const created: string[] = []
  const url = (blob: Blob) => {
    const u = URL.createObjectURL(blob)
    created.push(u)
    return u
  }
  const memory: Memory = {
    id: stored.id,
    judul: stored.judul,
    tanggal: stored.tanggal,
    cerita: stored.cerita,
    kota: stored.kota,
    lat: stored.lat,
    lng: stored.lng,
    foto: stored.foto.map((f) => ({ src: url(f.full), thumb: url(f.thumb), width: f.width, height: f.height })),
    asal: 'lokal',
    dibuat: stored.dibuat,
    dibuatOleh: stored.dibuatOleh,
  }
  urls.set(stored.id, created)
  return memory
}

/**
 * Semua kenangan di peta: contoh dari kode + dari Cloud Firestore (atau IndexedDB bila Firebase belum aktif).
 */
export function useMemories() {
  const [local, setLocal] = useState<Memory[]>([])
  const [storageReady, setStorageReady] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const urls = useRef(new Map<string, string[]>())
  const cloudMetaRef = useRef(new Map<string, CloudPhotoMeta[]>())
  const fullCacheRef = useRef(new Map<string, string>())
  const fetchingRef = useRef(new Set<string>())

  useEffect(() => {
    if (firebaseAktif && firebaseDb) {
      let cancelled = false
      const q = query(collection(firebaseDb, 'jejak'), orderBy('dibuat', 'desc'))
      const unsubscribe = onSnapshot(
        q,
        (snap) => {
          if (cancelled) return
          const nextMeta = new Map<string, CloudPhotoMeta[]>()
          const perluAmbil: { memoryId: string; mediaId: string }[] = []

          const list: Memory[] = snap.docs.map((d) => {
            const data = d.data() as CloudMemoryDoc
            const fotoMeta = Array.isArray(data.foto) ? data.foto : []
            nextMeta.set(d.id, fotoMeta)

            const foto = fotoMeta.map((f) => {
              const cached = fullCacheRef.current.get(f.id)
              if (f.url) {
                fullCacheRef.current.set(f.id, f.url)
              } else if (!cached && !fetchingRef.current.has(f.id)) {
                fetchingRef.current.add(f.id)
                perluAmbil.push({ memoryId: d.id, mediaId: f.id })
              }
              return {
                src: f.url ?? cached ?? f.thumb,
                thumb: f.thumb,
                width: f.width,
                height: f.height,
              }
            })

            return {
              id: d.id,
              judul: typeof data.judul === 'string' ? data.judul : 'Kenangan',
              tanggal: typeof data.tanggal === 'string' ? data.tanggal : undefined,
              cerita: typeof data.cerita === 'string' ? data.cerita : undefined,
              kota: typeof data.kota === 'string' ? data.kota : undefined,
              lat: typeof data.lat === 'number' ? data.lat : 0,
              lng: typeof data.lng === 'number' ? data.lng : 0,
              foto,
              asal: 'lokal',
              dibuat: typeof data.dibuat === 'number' ? data.dibuat : Date.now(),
              dibuatOleh: data.dibuatOleh,
            }
          })

          cloudMetaRef.current = nextMeta
          setLocal(list)
          setStorageReady(true)
          setLoaded(true)

          // Muat versi full-res dari koleksi `media` secara bertahap supaya pin peta langsung tampil instan.
          for (const item of perluAmbil) {
            void ambilMediaCloud(item.mediaId).then((entry) => {
              if (cancelled || !entry) return
              fullCacheRef.current.set(item.mediaId, entry.src)
              setLocal((sekarang) =>
                sekarang.map((m) => {
                  if (m.id !== item.memoryId) return m
                  const meta = cloudMetaRef.current.get(m.id) ?? []
                  return {
                    ...m,
                    foto: m.foto.map((f, idx) =>
                      meta[idx]?.id === item.mediaId ? { ...f, src: entry.src } : f,
                    ),
                  }
                }),
              )
            })
          }
        },
        () => {
          if (cancelled) return
          setStorageReady(false)
          setLoaded(true)
        },
      )
      return () => {
        cancelled = true
        unsubscribe()
      }
    }

    let cancelled = false
    const created = urls.current

    // Kenangan lama yang belum punya nama kota: dicarikan dari lokasinya, lalu disimpan.
    const fillMissingCities = async (records: StoredMemory[]) => {
      for (const record of records) {
        if (cancelled) return
        if (record.kota) continue
        const kota = await cityFor({ lat: record.lat, lng: record.lng })
        if (cancelled || !kota) continue
        try {
          await saveStoredMemory({ ...record, kota })
        } catch {
          continue
        }
        setLocal((list) => list.map((m) => (m.id === record.id ? { ...m, kota } : m)))
      }
    }

    listStoredMemories()
      .then((stored) => {
        if (cancelled) return
        setLocal(stored.map((s) => fromStored(s, created)))
        setLoaded(true)
        void fillMissingCities(stored)
      })
      .catch(() => {
        if (cancelled) return
        setStorageReady(false)
        setLoaded(true)
      })
    return () => {
      cancelled = true
      for (const list of created.values()) list.forEach((u) => URL.revokeObjectURL(u))
      created.clear()
    }
  }, [])

  const add = useCallback(async (input: NewMemory) => {
    if (firebaseAktif && firebaseDb) {
      const id = newId()
      const ownerUid = firebaseAuth?.currentUser?.uid
      const fotoMeta: CloudPhotoMeta[] = []
      const fotoRender: Memory['foto'] = []

      for (const p of input.photos) {
        const mediaId = newId()
        const hasil = await simpanMediaCloud({
          id: mediaId,
          jenis: 'foto',
          blob: p.full,
          thumb: p.thumb,
          ownerUid,
        })
        fullCacheRef.current.set(mediaId, hasil.src)
        fotoMeta.push({
          id: mediaId,
          thumb: hasil.thumb,
          ...(hasil.eksternal ? { url: hasil.src } : {}),
          width: p.width,
          height: p.height,
        })
        fotoRender.push({
          src: hasil.src,
          thumb: hasil.thumb,
          width: p.width,
          height: p.height,
        })
      }

      const dibuat = Date.now()
      const docData = bersihkanUndefined({
        judul: input.judul.trim(),
        tanggal: input.tanggal || undefined,
        cerita: input.cerita?.trim() || undefined,
        kota: input.kota?.trim() || undefined,
        lat: input.spot.lat,
        lng: input.spot.lng,
        foto: fotoMeta,
        dibuat,
        dibuatOleh: input.dibuatOleh,
        ownerUid,
      })

      await setDoc(doc(firebaseDb, 'jejak', id), docData)

      return {
        id,
        judul: docData.judul,
        tanggal: docData.tanggal,
        cerita: docData.cerita,
        kota: docData.kota,
        lat: docData.lat,
        lng: docData.lng,
        foto: fotoRender,
        asal: 'lokal' as const,
        dibuat,
        dibuatOleh: input.dibuatOleh,
      }
    }

    const stored: StoredMemory = {
      id: newId(),
      judul: input.judul.trim(),
      tanggal: input.tanggal || undefined,
      cerita: input.cerita?.trim() || undefined,
      kota: input.kota?.trim() || undefined,
      lat: input.spot.lat,
      lng: input.spot.lng,
      foto: input.photos.map((p) => ({ full: p.full, thumb: p.thumb, width: p.width, height: p.height })),
      dibuat: Date.now(),
      dibuatOleh: input.dibuatOleh,
    }
    await saveStoredMemory(stored)
    const memory = fromStored(stored, urls.current)
    setLocal((list) => [...list, memory])
    return memory
  }, [])

  const remove = useCallback(async (id: string) => {
    if (firebaseAktif && firebaseDb) {
      const meta = cloudMetaRef.current.get(id) ?? []
      await deleteDoc(doc(firebaseDb, 'jejak', id))
      for (const f of meta) {
        fullCacheRef.current.delete(f.id)
        if (!f.url) void hapusMediaCloud(f.id)
      }
      cloudMetaRef.current.delete(id)
      return
    }

    await deleteStoredMemory(id)
    urls.current.get(id)?.forEach((u) => URL.revokeObjectURL(u))
    urls.current.delete(id)
    setLocal((list) => list.filter((m) => m.id !== id))
  }, [])

  const memories = useMemo(() => [...contohKenangan, ...local].sort(byNewest), [local])

  return { memories, loaded, add, remove, storageReady }
}

export type MemoriesStore = ReturnType<typeof useMemories>
