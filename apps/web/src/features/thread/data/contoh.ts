import { normalisasiUsername } from '../../akun/storage'
import { circle } from '../../dashboard/data/circle'
import type { Kiriman } from '../types'

/** Kiriman contoh agar feed Thread tidak kosong saat pertama dibuka. */
export function contohKiriman(): Kiriman[] {
  const anggota = circle.members.map((m) => m.name)
  const pertama = anggota[0] ?? 'anggota_1'
  const kedua = anggota[1] ?? 'anggota_2'
  const ketiga = anggota[2] ?? 'anggota_3'
  const sekarang = Date.now()

  return [
    {
      id: 'contoh-thread-1',
      penulis: { username: normalisasiUsername(pertama), nama: pertama },
      isi: 'Akhirnya nongkrong juga abis lama wacana. Yang belum setor foto di Jejak Kita langsung taruh sini ya biar keliatan semua.',
      dibuat: sekarang - 1000 * 60 * 42,
      disukaiOleh: [normalisasiUsername(kedua), normalisasiUsername(ketiga)],
      balasan: [
        {
          id: 'contoh-balasan-1',
          penulis: { username: normalisasiUsername(kedua), nama: kedua },
          isi: 'Gas, nanti malem upload yang dari kamera hp biar ada lokasinya.',
          dibuat: sekarang - 1000 * 60 * 28,
        },
      ],
      contoh: true,
    },
    {
      id: 'contoh-thread-2',
      penulis: { username: 'harapanindah', nama: circle.name },
      isi: 'Selamat datang di Thread! Semua obrolan singkat, upload foto baru di Jejak Kita, dan tanda sudah bayar Langganan otomatis muncul di sini.',
      dibuat: sekarang - 1000 * 60 * 60 * 5,
      disukaiOleh: [normalisasiUsername(pertama)],
      balasan: [],
      contoh: true,
    },
  ]
}
