import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { rupiah, tanggalPendek } from '../../langganan/format'
import { keadaan, porsi, urutkan } from '../../langganan/periode'
import type { LanggananStore } from '../../langganan/useLangganan'
import { groupByCity, OTHER_KEY } from '../../peta/cities'
import { muatPeta } from '../../peta/muatPeta'
import type { MemoriesStore } from '../../peta/useMemories'
import { HeroHeader } from './HeroHeader'
import { Sapaan } from './Sapaan'
import './BannerTumpuk.css'

type BannerTumpukProps = {
  kenangan: MemoriesStore
  langganan: LanggananStore
  onPilihFitur: (id: string) => void
}

/**
 * Tumpukan banner ala beranda A24:
 * 1. Banner awal foto HARAPAN INDAH (tetap paling atas, menempel saat digulir).
 * 2. Banner besar "Jejak Kita" yang meluncur naik menutupi banner awal.
 * 3. Banner besar "Langganan" yang meluncur naik menutupi "Jejak Kita", lalu ikut naik ke daftar fitur.
 * Klik salah satu banner fitur untuk langsung membuka dan menggulir ke fiturnya di bawah.
 */
/** Judul besar selebar banner ala a24films.com (diukur dalam satuan em supaya pas tepi ke tepi). */
function JudulBanner({ teks }: { teks: string }) {
  const spanRef = useRef<HTMLSpanElement>(null)
  const [rasio, setRasio] = useState<number | null>(null)

  useEffect(() => {
    const el = spanRef.current
    if (!el) return
    let batal = false

    const ukur = () => {
      if (batal) return
      const fontSize = parseFloat(getComputedStyle(el).fontSize)
      if (!fontSize) return
      const lebar = el.getBoundingClientRect().width
      if (lebar > 0) setRasio(lebar / fontSize)
    }

    const style = getComputedStyle(el)
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`

    ukur()
    document.fonts.load(font, teks).then(ukur, ukur)
    document.fonts.ready.then(ukur, ukur)
    document.fonts.addEventListener('loadingdone', ukur)

    return () => {
      batal = true
      document.fonts.removeEventListener('loadingdone', ukur)
    }
  }, [teks])

  return (
    <h2
      className="banner-judul"
      style={rasio ? ({ '--judul-em': rasio } as CSSProperties) : undefined}
    >
      <span ref={spanRef}>{teks}</span>
    </h2>
  )
}

export function BannerTumpuk({ kenangan, langganan, onPilihFitur }: BannerTumpukProps) {
  const [hariIni] = useState(() => new Date())
  const slideJejakRef = useRef<HTMLElement>(null)
  const slideLanggananRef = useRef<HTMLElement>(null)

  const jumlahKota = groupByCity(kenangan.memories).filter((f) => f.key !== OTHER_KEY).length
  const terbaru = kenangan.memories[0]
  const sampul = kenangan.memories.find((m) => m.foto.length > 0)?.foto[0]

  const utama = urutkan(langganan.items, hariIni)[0]
  const keadaanUtama = utama ? keadaan(utama, hariIni) : null
  const perOrang = utama ? porsi(utama).perOrang : 0
  const statusUtama =
    utama && keadaanUtama
      ? keadaanUtama.lunasSemua
        ? `Lunas sampai ${tanggalPendek(keadaanUtama.periode.berikutnya)}`
        : `${keadaanUtama.sudahBayar}/${keadaanUtama.penagihan.length} sudah bayar · jatuh tempo ${tanggalPendek(keadaanUtama.periode.jatuhTempo)}`
      : null

  // Parallax halus ala A24: media bergeser pelan saat banner naik masuk layar, tanpa re-render React.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const slides = [slideJejakRef.current, slideLanggananRef.current].filter(
      (el): el is HTMLElement => el !== null,
    )
    if (slides.length === 0) return

    let frame = 0
    const perbarui = () => {
      frame = 0
      const tinggi = window.innerHeight || 1
      for (const slide of slides) {
        const rect = slide.getBoundingClientRect()
        const progress = Math.min(1, Math.max(0, rect.top / tinggi))
        slide.style.setProperty('--geser', `${(-progress * 9).toFixed(2)}%`)
      }
    }

    const jadwalkan = () => {
      if (!frame) frame = requestAnimationFrame(perbarui)
    }

    perbarui()
    window.addEventListener('scroll', jadwalkan, { passive: true })
    window.addEventListener('resize', jadwalkan, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', jadwalkan)
      window.removeEventListener('resize', jadwalkan)
    }
  }, [])

  return (
    <section className="tumpuk" aria-label="Sorotan fitur">
      <div className="tumpuk-slide tumpuk-slide--lengket tumpuk-slide--awal" style={{ '--z': 1 } as CSSProperties}>
        <Sapaan />
        <HeroHeader layout="fullscreen" />
      </div>

      <article ref={slideJejakRef} className="tumpuk-slide tumpuk-slide--lengket" style={{ '--z': 2 } as CSSProperties}>
        <button
          type="button"
          className="banner-tombol banner-tombol--jejak"
          onClick={() => onPilihFitur('jejak-kita')}
          onPointerEnter={muatPeta}
          onFocus={muatPeta}
        >
          <div className="banner-media" aria-hidden="true">
            <div className="banner-media-skala">
              {sampul && <img className="banner-foto" src={sampul.src} alt="" />}
            </div>
            <div className="banner-grid" />
            <div className="banner-vignette" />
          </div>

          <div className="banner-atas">
            <span className="banner-indeks">01 · {jumlahKota} kota</span>
            {terbaru && (
              <span className="banner-samping">
                {terbaru.kota ? `${terbaru.kota} — ` : ''}
                {terbaru.judul}
              </span>
            )}
          </div>

          <div className="banner-konten">
            <span className="banner-cta">
              Buka peta{' '}
              <span className="banner-panah" aria-hidden="true">
                →
              </span>
            </span>
            <JudulBanner teks="Jejak Kita" />
          </div>
        </button>
      </article>

      <article
        ref={slideLanggananRef}
        className="tumpuk-slide tumpuk-slide--akhir"
        style={{ '--z': 3 } as CSSProperties}
      >
        <button
          type="button"
          className="banner-tombol banner-tombol--langganan"
          style={{ '--warna': utama?.warna ?? '#ffffff' } as CSSProperties}
          onClick={() => onPilihFitur('langganan')}
        >
          <div className="banner-media" aria-hidden="true">
            <div className="banner-media-skala">
              <div className="banner-poster" />
            </div>
            <div className="banner-grid" />
            <div className="banner-vignette" />
          </div>

          <div className="banner-atas">
            <span className="banner-indeks">02 · {langganan.items.length} layanan</span>
            <span className="banner-samping">
              {utama
                ? `${utama.layanan} · ${rupiah(perOrang)}/orang${statusUtama ? ` · ${statusUtama}` : ''}`
                : 'Patungan bareng'}
            </span>
          </div>

          <div className="banner-konten">
            <span className="banner-cta">
              Lihat langganan{' '}
              <span className="banner-panah" aria-hidden="true">
                →
              </span>
            </span>
            <JudulBanner teks="Langganan" />
          </div>
        </button>
      </article>
    </section>
  )
}
