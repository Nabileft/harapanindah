import { useEffect, useRef, useState, type CSSProperties } from 'react'
import jejakKitaFoto from '../../../assets/banners/jejak-kita.jpg'
import { urutkan } from '../../langganan/periode'
import type { LanggananStore } from '../../langganan/useLangganan'
import { muatPeta } from '../../peta/muatPeta'
import { HeroHeader } from './HeroHeader'
import { Sapaan } from './Sapaan'
import './BannerTumpuk.css'

type BannerTumpukProps = {
  langganan: LanggananStore
  onPilihFitur: (id: string) => void
}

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

/**
 * Tumpukan banner ala beranda A24:
 * 1. Banner awal foto Harapan Indah (menempel saat digulir, sedikit mundur + meredup saat tertutup).
 * 2. Banner besar "Jejak Kita" yang meluncur naik menutupi banner awal dengan parallax 0.25×.
 * 3. Banner besar "Langganan" yang meluncur naik, lalu bingkai sampingnya menyempit masuk ke daftar fitur.
 * Di browser yang mendukung CSS `animation-timeline: view()`, animasi berjalan 100% di GPU tanpa JS scroll;
 * selain itu memakai fallback ringan berbasis requestAnimationFrame.
 */
export function BannerTumpuk({ langganan, onPilihFitur }: BannerTumpukProps) {
  const [hariIni] = useState(() => new Date())
  const tumpukRef = useRef<HTMLElement>(null)
  const slideAwalRef = useRef<HTMLDivElement>(null)
  const slideJejakRef = useRef<HTMLElement>(null)
  const slideLanggananRef = useRef<HTMLElement>(null)

  const utama = urutkan(langganan.items, hariIni)[0]

  // Fallback JS hanya aktif bila browser belum mendukung `animation-timeline: view()`.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timeline', 'view()')) return

    const tumpuk = tumpukRef.current
    const slides = [slideAwalRef.current, slideJejakRef.current, slideLanggananRef.current].filter(
      (el): el is HTMLElement => el !== null,
    )
    if (!tumpuk || slides.length === 0) return

    let frame = 0
    const perbarui = () => {
      frame = 0
      const vh = window.innerHeight || 1
      let y = tumpuk.getBoundingClientRect().top

      for (const slide of slides) {
        const h = slide.offsetHeight || 1
        const masuk = Math.min(1, Math.max(0, (vh - y) / vh))
        const keluar = Math.min(1, Math.max(0, -y / h))
        slide.style.setProperty('--masuk', masuk.toFixed(4))
        slide.style.setProperty('--keluar', keluar.toFixed(4))
        y += h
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
    <section ref={tumpukRef} className="tumpuk" aria-label="Sorotan fitur">
      <div
        ref={slideAwalRef}
        className="tumpuk-slide tumpuk-slide--lengket tumpuk-slide--awal"
        style={{ '--z': 1 } as CSSProperties}
      >
        <div className="tumpuk-kertas">
          <Sapaan />
          <HeroHeader layout="fullscreen" />
          <div className="tumpuk-gelap" aria-hidden="true" />
        </div>
      </div>

      <article
        ref={slideJejakRef}
        className="tumpuk-slide tumpuk-slide--lengket tumpuk-slide--jejak"
        style={{ '--z': 2 } as CSSProperties}
      >
        <button
          type="button"
          className="banner-tombol banner-tombol--jejak"
          onClick={() => onPilihFitur('jejak-kita')}
          onPointerEnter={muatPeta}
          onFocus={muatPeta}
        >
          <div className="banner-media" aria-hidden="true">
            <div className="banner-media-skala">
              <img className="banner-foto" src={jejakKitaFoto} alt="" />
            </div>
            <div className="banner-vignette" />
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

          <div className="tumpuk-gelap" aria-hidden="true" />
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
          style={{ '--warna': utama?.warna ?? '#fa243c' } as CSSProperties}
          onClick={() => onPilihFitur('langganan')}
        >
          <div className="banner-media" aria-hidden="true">
            <div className="banner-media-skala">
              <div className="banner-poster" />
            </div>
            <div className="banner-vignette" />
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
