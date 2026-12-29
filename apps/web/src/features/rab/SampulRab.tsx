import { rupiah } from '../langganan/format'
import { ringkasanSemua } from './hitung'
import type { AcaraRab } from './types'

/** Gambar pratinjau saat judul "RAB" di-hover: ringkasan sisa talangan tongkrongan. */
export function SampulRab({ acara }: { acara: AcaraRab[] }) {
  const total = ringkasanSemua(acara)
  const terbaru = acara[0]

  return (
    <div className="sampul-rab">
      <p className="sampul-rab-atas">
        <span>Dana Talang</span>
        <span>{acara.length} acara</span>
      </p>
      <div>
        <p className="sampul-rab-angka">
          {total.sisaTagihan > 0 ? rupiah(total.sisaTagihan) : 'Semua lunas'}
        </p>
        <p className="sampul-rab-info">
          {total.sisaTagihan > 0
            ? `${total.jumlahBelumBayar} orang belum ganti`
            : terbaru
              ? `Terakhir: ${terbaru.nama}`
              : 'Belum ada catatan acara'}
        </p>
      </div>
    </div>
  )
}
