import type { AcaraRab, PengeluaranRab, RekapTagihan } from './types'

/** Hitungan porsi per orang dan status lunas untuk satu item pengeluaran. */
export function porsiItem(item: PengeluaranRab) {
  const jumlahPeserta = Math.max(1, item.peserta.length)
  const perOrang = Math.floor(item.nominal / jumlahPeserta)
  const penagihan = item.peserta.filter((nama) => nama !== item.ditalangiOleh)
  const sudahBayar = penagihan.filter((nama) => item.lunas.includes(nama)).length
  const belumBayar = penagihan.length - sudahBayar
  const sisaTagihan = belumBayar * perOrang
  const lunasSemua = belumBayar === 0

  return {
    perOrang,
    penagihan,
    sudahBayar,
    belumBayar,
    sisaTagihan,
    lunasSemua,
  }
}

/** Menggabungkan semua hutang yang belum diganti dalam satu acara per pasangan (dari → ke). */
export function rekapTagihanAcara(acara: AcaraRab): RekapTagihan[] {
  const peta = new Map<string, RekapTagihan>()

  for (const item of acara.pengeluaran) {
    const { perOrang, penagihan } = porsiItem(item)
    if (perOrang <= 0) continue

    for (const nama of penagihan) {
      if (item.lunas.includes(nama)) continue
      const kunci = `${nama}\0${item.ditalangiOleh}`
      const ada = peta.get(kunci)
      if (ada) {
        ada.jumlah += perOrang
        ada.itemIds.push(item.id)
      } else {
        peta.set(kunci, {
          dari: nama,
          ke: item.ditalangiOleh,
          jumlah: perOrang,
          itemIds: [item.id],
        })
      }
    }
  }

  return Array.from(peta.values()).sort((a, b) => b.jumlah - a.jumlah)
}

export function ringkasanAcara(acara: AcaraRab) {
  let total = 0
  let sisaTagihan = 0
  let jumlahBelumBayar = 0

  for (const item of acara.pengeluaran) {
    const info = porsiItem(item)
    total += item.nominal
    sisaTagihan += info.sisaTagihan
    jumlahBelumBayar += info.belumBayar
  }

  return {
    total,
    sisaTagihan,
    jumlahBelumBayar,
    lunasSemua: jumlahBelumBayar === 0,
  }
}

export function ringkasanSemua(acaraList: AcaraRab[]) {
  let total = 0
  let sisaTagihan = 0
  let jumlahBelumBayar = 0
  let acaraAktif = 0

  for (const acara of acaraList) {
    const info = ringkasanAcara(acara)
    total += info.total
    sisaTagihan += info.sisaTagihan
    jumlahBelumBayar += info.jumlahBelumBayar
    if (!info.lunasSemua) acaraAktif += 1
  }

  return {
    total,
    sisaTagihan,
    jumlahBelumBayar,
    acaraAktif,
  }
}
