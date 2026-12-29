import { useMemo, useRef } from 'react'
import { usePengguna } from '../akun/usePengguna'
import { DaftarFitur, type DaftarFiturHandle } from '../fitur/DaftarFitur'
import { useLangganan } from '../langganan/useLangganan'
import { useMemories, type NewMemory } from '../peta/useMemories'
import { porsiItem } from '../rab/hitung'
import { useRab } from '../rab/useRab'
import { useThread } from '../thread/useThread'
import { BannerTumpuk } from './components/BannerTumpuk'
import { Sapaan } from './components/Sapaan'

export function DashboardPage() {
  const { akun } = usePengguna()
  const kenanganAsli = useMemories()
  const langgananAsli = useLangganan()
  const rabAsli = useRab()
  const thread = useThread()
  const daftarRef = useRef<DaftarFiturHandle>(null)

  const kenangan = useMemo(
    () => ({
      ...kenanganAsli,
      add: async (input: NewMemory) => {
        const baru = await kenanganAsli.add(input)
        thread.catatKenangan(baru, akun)
        return baru
      },
    }),
    [kenanganAsli, thread, akun],
  )

  const langganan = useMemo(
    () => ({
      ...langgananAsli,
      tandaiBayar: (id: string, nama: string, kunci: string) => {
        const item = langgananAsli.items.find((it) => it.id === id)
        const sudahBayar = item?.lunas[kunci]?.includes(nama) ?? false
        langgananAsli.tandaiBayar(id, nama, kunci)
        if (!item) return
        if (sudahBayar) {
          thread.hapusCatatanBayar(id, nama, kunci)
        } else {
          thread.catatBayar(item, nama, kunci)
        }
      },
    }),
    [langgananAsli, thread],
  )

  const rab = useMemo(
    () => ({
      ...rabAsli,
      tandaiLunas: (acaraId: string, itemId: string, nama: string) => {
        const acara = rabAsli.acara.find((ev) => ev.id === acaraId)
        const item = acara?.pengeluaran.find((it) => it.id === itemId)
        const sudah = item?.lunas.includes(nama) ?? false
        rabAsli.tandaiLunas(acaraId, itemId, nama)
        if (!acara || !item || item.ditalangiOleh === nama) return
        if (sudah) {
          thread.hapusCatatanBayarRab(acaraId, itemId, nama)
        } else {
          thread.catatBayarRab({
            acaraId,
            itemId,
            acara: acara.nama,
            judul: item.judul,
            perOrang: porsiItem(item).perOrang,
            penerima: item.ditalangiOleh,
            pembayar: nama,
          })
        }
      },
      lunasiPasangan: (acaraId: string, dari: string, ke: string) => {
        const acara = rabAsli.acara.find((ev) => ev.id === acaraId)
        rabAsli.lunasiPasangan(acaraId, dari, ke)
        if (!acara) return
        for (const item of acara.pengeluaran) {
          if (item.ditalangiOleh !== ke || !item.peserta.includes(dari) || item.lunas.includes(dari)) {
            continue
          }
          thread.catatBayarRab({
            acaraId,
            itemId: item.id,
            acara: acara.nama,
            judul: item.judul,
            perOrang: porsiItem(item).perOrang,
            penerima: ke,
            pembayar: dari,
          })
        }
      },
    }),
    [rabAsli, thread],
  )

  return (
    <main>
      <Sapaan onPilihFitur={(id) => daftarRef.current?.buka(id)} />
      <BannerTumpuk onPilihFitur={(id) => daftarRef.current?.buka(id)} />
      <DaftarFitur
        ref={daftarRef}
        kenangan={kenangan}
        langganan={langganan}
        rab={rab}
        thread={thread}
      />
    </main>
  )
}
