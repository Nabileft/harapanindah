import { useMemo, useRef } from 'react'
import { usePengguna } from '../akun/usePengguna'
import { DaftarFitur, type DaftarFiturHandle } from '../fitur/DaftarFitur'
import { useLangganan } from '../langganan/useLangganan'
import { useMemories, type NewMemory } from '../peta/useMemories'
import { useThread } from '../thread/useThread'
import { BannerTumpuk } from './components/BannerTumpuk'

export function DashboardPage() {
  const { akun } = usePengguna()
  const kenanganAsli = useMemories()
  const langgananAsli = useLangganan()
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

  return (
    <main>
      <BannerTumpuk onPilihFitur={(id) => daftarRef.current?.buka(id)} />
      <DaftarFitur ref={daftarRef} kenangan={kenangan} langganan={langganan} thread={thread} />
    </main>
  )
}
