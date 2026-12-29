import { useEffect, useRef, useState, type CSSProperties } from 'react'
import jejakKitaFoto from '../../../assets/banners/jejak-kita.jpg'
import { muatPeta } from '../../peta/muatPeta'
import { HeroHeader } from './HeroHeader'
import { Sapaan } from './Sapaan'
import './BannerTumpuk.css'

type BannerTumpukProps = {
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
 * 3. Banner besar "Langganan" yang meluncur naik menutupi "Jejak Kita".
 * 4. Banner besar "Thread" yang meluncur naik, lalu bingkai sampingnya menyempit masuk ke daftar fitur.
 * Di browser yang mendukung CSS `animation-timeline: view()`, animasi berjalan 100% di GPU tanpa JS scroll;
 * selain itu memakai fallback ringan berbasis requestAnimationFrame.
 */
export function BannerTumpuk({ onPilihFitur }: BannerTumpukProps) {
  const tumpukRef = useRef<HTMLElement>(null)
  const slideAwalRef = useRef<HTMLDivElement>(null)
  const slideJejakRef = useRef<HTMLElement>(null)
  const slideLanggananRef = useRef<HTMLElement>(null)
  const slideThreadRef = useRef<HTMLElement>(null)

  // Fallback JS hanya aktif bila browser belum mendukung `animation-timeline: view()`.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timeline', 'view()')) return

    const tumpuk = tumpukRef.current
    const slides = [
      slideAwalRef.current,
      slideJejakRef.current,
      slideLanggananRef.current,
      slideThreadRef.current,
    ].filter((el): el is HTMLElement => el !== null)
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
        className="tumpuk-slide tumpuk-slide--lengket tumpuk-slide--langganan"
        style={{ '--z': 3 } as CSSProperties}
      >
        <button
          type="button"
          className="banner-tombol banner-tombol--langganan"
          onClick={() => onPilihFitur('langganan')}
        >
          <div className="banner-media" aria-hidden="true">
            <div className="banner-media-skala">
              <div className="banner-am">
                <div className="banner-am-glow" />
                <div className="banner-am-mark">
                  <svg className="banner-am-apple" viewBox="0 0 814 1000" fill="url(#am-frost)">
                    <defs>
                      <linearGradient id="am-frost" x1="0%" y1="0%" x2="18%" y2="100%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="60%" stopColor="#f2f5fb" />
                        <stop offset="100%" stopColor="#d7e1f2" />
                      </linearGradient>
                    </defs>
                    <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z" />
                  </svg>
                  <span className="banner-am-text">Music</span>
                </div>
              </div>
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

          <div className="tumpuk-gelap" aria-hidden="true" />
        </button>
      </article>

      <article
        ref={slideThreadRef}
        className="tumpuk-slide tumpuk-slide--akhir tumpuk-slide--thread"
        style={{ '--z': 4 } as CSSProperties}
      >
        <button
          type="button"
          className="banner-tombol banner-tombol--thread"
          onClick={() => onPilihFitur('thread')}
        >
          <div className="banner-media" aria-hidden="true">
            <div className="banner-media-skala">
              <div className="banner-th">
                <div className="banner-th-glow" />
                <svg className="banner-th-art" viewBox="0 0 800 520" fill="none">
                  <path
                    d="M210 70v380"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="2"
                  />
                  <circle cx="210" cy="140" r="24" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
                  <rect x="260" y="122" width="290" height="16" rx="8" fill="rgba(255,255,255,0.68)" />
                  <rect x="260" y="152" width="200" height="12" rx="6" fill="rgba(255,255,255,0.28)" />

                  <circle cx="210" cy="255" r="20" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.32)" strokeWidth="2" />
                  <rect x="260" y="240" width="240" height="14" rx="7" fill="rgba(255,255,255,0.52)" />
                  <rect x="260" y="266" width="150" height="12" rx="6" fill="rgba(255,255,255,0.22)" />

                  <circle cx="210" cy="360" r="16" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
                  <rect x="260" y="349" width="180" height="12" rx="6" fill="rgba(255,255,255,0.36)" />
                </svg>
              </div>
            </div>
            <div className="banner-vignette" />
          </div>

          <div className="banner-konten">
            <span className="banner-cta">
              Buka thread{' '}
              <span className="banner-panah" aria-hidden="true">
                →
              </span>
            </span>
            <JudulBanner teks="Thread" />
          </div>
        </button>
      </article>
    </section>
  )
}
