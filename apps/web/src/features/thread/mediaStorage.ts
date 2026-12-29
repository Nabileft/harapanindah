import { preparePhoto } from '../peta/photos'

const DB_NAME = 'tongkrongan-thread-media'
const STORE = 'media'

export const MAKS_MEDIA_KIRIMAN = 4
export const MAKS_UKURAN_VIDEO = 60 * 1024 * 1024 // 60 MB

export type StoredThreadMedia = {
  id: string
  jenis: 'foto' | 'video'
  blob: Blob
  thumb?: Blob
}

export type MediaSiap = {
  id: string
  jenis: 'foto' | 'video'
  mime: string
  nama: string
  blob: Blob
  thumb?: Blob
  lebar?: number
  tinggi?: number
  previewUrl: string
}

const idMediaBaru = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

let database: Promise<IDBDatabase> | null = null

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return database
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDatabase()
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode)
    const request = action(transaction.objectStore(STORE))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

export const listThreadMedia = () => run<StoredThreadMedia[]>('readonly', (store) => store.getAll())
export const saveThreadMedia = (item: StoredThreadMedia) => run('readwrite', (store) => store.put(item))
export const deleteThreadMedia = (id: string) => run('readwrite', (store) => store.delete(id))

/** Memproses file foto/video dari input sebelum disimpan dan ditampilkan di Thread. */
export async function siapkanMedia(file: File): Promise<MediaSiap> {
  if (file.type.startsWith('image/')) {
    const prepared = await preparePhoto(file)
    return {
      id: idMediaBaru(),
      jenis: 'foto',
      mime: 'image/jpeg',
      nama: file.name || 'foto.jpg',
      blob: prepared.full,
      thumb: prepared.thumb,
      lebar: prepared.width,
      tinggi: prepared.height,
      previewUrl: URL.createObjectURL(prepared.thumb),
    }
  }

  if (file.type.startsWith('video/')) {
    if (file.size > MAKS_UKURAN_VIDEO) {
      throw new Error(`Ukuran video "${file.name}" melebihi 60 MB.`)
    }
    return {
      id: idMediaBaru(),
      jenis: 'video',
      mime: file.type,
      nama: file.name || 'video.mp4',
      blob: file,
      previewUrl: URL.createObjectURL(file),
    }
  }

  throw new Error('Format file tidak didukung. Pilih foto atau video.')
}
