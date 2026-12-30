import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
import { firebaseDb } from './firebase'

const CLOUDINARY_CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined
const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined

export const cloudinaryAktif = Boolean(CLOUDINARY_CLOUD && CLOUDINARY_PRESET)

const MAX_FULL_BYTES = 480_000
const MAX_THUMB_BYTES = 55_000

function blobKeDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(blob)
  })
}

function gambarKeBlob(img: ImageBitmap | HTMLImageElement, maxSisi: number, kualitas: number): Promise<Blob> {
  const lebarAsli = 'naturalWidth' in img ? img.naturalWidth : img.width
  const tinggiAsli = 'naturalHeight' in img ? img.naturalHeight : img.height
  const skala = Math.min(1, maxSisi / Math.max(lebarAsli, tinggiAsli))
  const lebar = Math.max(1, Math.round(lebarAsli * skala))
  const tinggi = Math.max(1, Math.round(tinggiAsli * skala))

  const canvas = document.createElement('canvas')
  canvas.width = lebar
  canvas.height = tinggi
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Canvas tidak tersedia.'))
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, lebar, tinggi)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal mengompres gambar.'))),
      'image/jpeg',
      kualitas,
    )
  })
}

async function decodeGambar(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' })
  } catch {
    const url = URL.createObjectURL(blob)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return img
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

/** Mengompres gambar menjadi data URL JPEG di bawah batas byte agar muat di dokumen Firestore (< 1 MB). */
async function kompresKeDataUrl(blob: Blob, maxSisi: number, maxBytes: number): Promise<string> {
  const img = await decodeGambar(blob)
  try {
    const kualitasList = [0.78, 0.65, 0.52]
    let sisi = maxSisi
    let terakhir: Blob = blob

    for (let putaran = 0; putaran < 3; putaran += 1) {
      for (const q of kualitasList) {
        const hasil = await gambarKeBlob(img, sisi, q)
        terakhir = hasil
        if (hasil.size <= maxBytes) {
          return await blobKeDataUrl(hasil)
        }
      }
      sisi = Math.round(sisi * 0.72)
    }

    return await blobKeDataUrl(terakhir)
  } finally {
    if ('close' in img) img.close()
  }
}

async function unggahKeCloudinary(
  blob: Blob,
  jenis: 'foto' | 'video',
): Promise<{ src: string; thumb: string }> {
  const form = new FormData()
  form.append('file', blob)
  form.append('upload_preset', CLOUDINARY_PRESET ?? '')

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/auto/upload`, {
    method: 'POST',
    body: form,
  })
  if (!res.ok) {
    throw new Error('Gagal mengunggah media ke Cloudinary.')
  }
  const data = (await res.json()) as { secure_url?: string }
  if (!data.secure_url) {
    throw new Error('Respons Cloudinary tidak berisi URL media.')
  }
  const url = data.secure_url
  const thumb =
    jenis === 'foto' ? url.replace('/upload/', '/upload/c_limit,w_480,q_auto/') : url
  return { src: url, thumb }
}

export async function simpanMediaCloud(input: {
  id: string
  jenis: 'foto' | 'video'
  blob: Blob
  thumb?: Blob
  ownerUid?: string
}): Promise<{ src: string; thumb: string; eksternal: boolean }> {
  if (cloudinaryAktif) {
    const { src, thumb } = await unggahKeCloudinary(input.blob, input.jenis)
    return { src, thumb, eksternal: true }
  }

  if (input.jenis === 'video') {
    throw new Error('Upload video memerlukan Cloudinary (gratis). Foto sudah bisa langsung dikirim sekarang.')
  }

  if (!firebaseDb) {
    throw new Error('Firebase belum aktif.')
  }

  const [src, thumb] = await Promise.all([
    kompresKeDataUrl(input.blob, 1440, MAX_FULL_BYTES),
    kompresKeDataUrl(input.thumb ?? input.blob, 480, MAX_THUMB_BYTES),
  ])

  await setDoc(doc(firebaseDb, 'media', input.id), {
    id: input.id,
    ownerUid: input.ownerUid ?? null,
    jenis: 'foto',
    src,
    thumb,
    dibuat: Date.now(),
  })

  return { src, thumb, eksternal: false }
}

export async function ambilMediaCloud(id: string): Promise<{ src: string; thumb?: string } | null> {
  if (!firebaseDb) return null
  try {
    const snap = await getDoc(doc(firebaseDb, 'media', id))
    if (!snap.exists()) return null
    const data = snap.data() as { src?: unknown; thumb?: unknown }
    if (typeof data.src !== 'string') return null
    return {
      src: data.src,
      thumb: typeof data.thumb === 'string' ? data.thumb : undefined,
    }
  } catch {
    return null
  }
}

export async function hapusMediaCloud(id: string): Promise<void> {
  if (!firebaseDb) return
  try {
    await deleteDoc(doc(firebaseDb, 'media', id))
  } catch {
    // Abaikan kegagalan hapus media (misal media eksternal Cloudinary atau sudah terhapus).
  }
}
