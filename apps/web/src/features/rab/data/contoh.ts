import { circle } from '../../dashboard/data/circle'
import type { AcaraRab } from '../types'

/** Contoh satu acara agar fitur RAB langsung kelihatan cara kerjanya saat pertama dibuka. */
export function contohRab(): AcaraRab[] {
  const anggota = circle.members.map((m) => m.name)
  const a0 = anggota[0] ?? 'Anggota 1'
  const a1 = anggota[1] ?? 'Anggota 2'
  const a2 = anggota[2] ?? 'Anggota 3'
  const sekarang = Date.now()

  return [
    {
      id: 'contoh-rab-pantai',
      nama: 'Malam di pantai',
      pengeluaran: [
        {
          id: 'contoh-rab-item-1',
          judul: 'Bensin & tol',
          nominal: 150000,
          ditalangiOleh: a0,
          peserta: anggota.length > 0 ? anggota : [a0],
          lunas: [a1].filter((n) => n !== a0),
          dibuat: sekarang - 1000 * 60 * 60 * 3,
        },
        {
          id: 'contoh-rab-item-2',
          judul: 'Kopi & camilan',
          nominal: 125000,
          ditalangiOleh: a2,
          peserta: anggota.length > 0 ? anggota : [a2],
          lunas: [a0, a1].filter((n) => n !== a2),
          dibuat: sekarang - 1000 * 60 * 60 * 2,
        },
      ],
      contoh: true,
      dibuat: sekarang - 1000 * 60 * 60 * 4,
    },
  ]
}
