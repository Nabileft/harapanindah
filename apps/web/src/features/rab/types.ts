export type PengeluaranRab = {
  id: string
  judul: string
  /** Harga total pengeluaran dalam rupiah. */
  nominal: number
  /** Nama anggota yang menalangi di awal. */
  ditalangiOleh: string
  /** Semua anggota yang ikut patungan, termasuk yang menalangi. */
  peserta: string[]
  /** Anggota (selain penalang) yang sudah mengganti uangnya. */
  lunas: string[]
  dibuat: number
}

export type AcaraRab = {
  id: string
  nama: string
  /** Format YYYY-MM-DD, boleh kosong. */
  tanggal?: string
  pengeluaran: PengeluaranRab[]
  /** Nama pembuat acara; hanya pembuat yang bisa menghapus acara. */
  dibuatOleh?: string
  contoh?: boolean
  dibuat: number
}

export type RekapTagihan = {
  dari: string
  ke: string
  jumlah: number
  itemIds: string[]
}
