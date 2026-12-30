export type Penulis = {
  username: string
  nama: string
}

export type Balasan = {
  id: string
  penulis: Penulis
  isi: string
  dibuat: number
}

export type AktivitasKenangan = {
  jenis: 'kenangan'
  memoryId: string
  judul: string
  kota?: string
  jumlahFoto: number
}

export type AktivitasBayar = {
  jenis: 'bayar'
  langgananId: string
  layanan: string
  warna: string
  perOrang: number
  pemilik: string
  periode: string
  pembayar: string
}

export type AktivitasRab = {
  jenis: 'rab'
  acaraId: string
  itemId: string
  acara: string
  judul: string
  perOrang: number
  penerima: string
  pembayar: string
}

export type MediaMeta = {
  id: string
  jenis: 'foto' | 'video'
  mime: string
  nama: string
  lebar?: number
  tinggi?: number
  /** URL eksternal (misal Cloudinary) bila tidak disimpan di koleksi `media` Firestore. */
  url?: string
  thumbUrl?: string
}

export type Kiriman = {
  id: string
  penulis: Penulis
  isi: string
  dibuat: number
  disukaiOleh: string[]
  balasan: Balasan[]
  media?: MediaMeta[]
  aktivitas?: AktivitasKenangan | AktivitasBayar | AktivitasRab
  contoh?: boolean
}
