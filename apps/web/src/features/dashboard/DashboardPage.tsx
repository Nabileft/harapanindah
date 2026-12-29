import { useRef } from 'react'
import { DaftarFitur, type DaftarFiturHandle } from '../fitur/DaftarFitur'
import { useLangganan } from '../langganan/useLangganan'
import { useMemories } from '../peta/useMemories'
import { BannerTumpuk } from './components/BannerTumpuk'

export function DashboardPage() {
  const kenangan = useMemories()
  const langganan = useLangganan()
  const daftarRef = useRef<DaftarFiturHandle>(null)

  return (
    <main>
      <BannerTumpuk
        kenangan={kenangan}
        langganan={langganan}
        onPilihFitur={(id) => daftarRef.current?.buka(id)}
      />
      <DaftarFitur ref={daftarRef} kenangan={kenangan} langganan={langganan} />
    </main>
  )
}
