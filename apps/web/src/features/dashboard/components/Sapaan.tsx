import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PanelAuth } from '../../akun/PanelAuth'
import { usePengguna } from '../../akun/usePengguna'
import { muatPeta } from '../../peta/muatPeta'
import './Sapaan.css'

const NAV_FITUR = [
  { id: 'jejak-kita', label: 'Jejak Kita', siapkan: muatPeta },
  { id: 'langganan', label: 'Langganan' },
  { id: 'dana-talang', label: 'Dana Talang' },
  { id: 'thread', label: 'Thread' },
] as const

type SapaanProps = {
  onPilihFitur: (id: string) => void
}

/**
 * Bar navigasi atas ala a24films.com (tetap di atas layar, tanpa latar belakang):
 * - Hilang mulus saat digulir ke bawah, muncul lagi saat digulir ke atas.
 * - Teks putih di atas banner gelap, otomatis berubah hitam saat masuk area putih daftar fitur.
 */
export function Sapaan({ onPilihFitur }: SapaanProps) {
  const { akun, keluar } = usePengguna()
  const [menuTerbuka, setMenuTerbuka] = useState(false)
  const [bukaAuth, setBukaAuth] = useState(false)
  const [terlihat, setTerlihat] = useState(true)
  const [diLatarTerang, setDiLatarTerang] = useState(false)
  const lastYRef = useRef(0)

  useEffect(() => {
    lastYRef.current = Math.max(0, window.scrollY)
    const tanganiScroll = () => {
      const y = Math.max(0, window.scrollY)
      const fiturEl = document.querySelector<HTMLElement>('.fitur')
      setDiLatarTerang(fiturEl ? fiturEl.getBoundingClientRect().top <= 48 : false)

      if (y <= 24) {
        setTerlihat(true)
        lastYRef.current = y
        return
      }

      const delta = y - lastYRef.current
      if (Math.abs(delta) < 8) return

      if (delta > 0 && y > 72 && !menuTerbuka && !bukaAuth) {
        setTerlihat(false)
      } else if (delta < 0) {
        setTerlihat(true)
      }
      lastYRef.current = y
    }

    tanganiScroll()
    window.addEventListener('scroll', tanganiScroll, { passive: true })
    window.addEventListener('resize', tanganiScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', tanganiScroll)
      window.removeEventListener('resize', tanganiScroll)
    }
  }, [menuTerbuka, bukaAuth])

  useEffect(() => {
    if (!menuTerbuka && !bukaAuth) return
    const tanganiTombol = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuTerbuka(false)
      setBukaAuth(false)
    }
    window.addEventListener('keydown', tanganiTombol)
    return () => window.removeEventListener('keydown', tanganiTombol)
  }, [menuTerbuka, bukaAuth])

  const pilih = (id: string) => {
    setMenuTerbuka(false)
    onPilihFitur(id)
  }

  return (
    <>
      <div
        className="sapaan-bar"
        data-terlihat={terlihat || menuTerbuka || bukaAuth}
        data-terang={diLatarTerang}
      >
        <div className="sapaan-kiri">
          <nav className="sapaan-nav" aria-label="Navigasi fitur">
            {NAV_FITUR.map((item) => (
              <button
                key={item.id}
                type="button"
                className="sapaan-link"
                onClick={() => pilih(item.id)}
                onPointerEnter={'siapkan' in item ? item.siapkan : undefined}
                onFocus={'siapkan' in item ? item.siapkan : undefined}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="sapaan-menu-btn"
            aria-label={menuTerbuka ? 'Tutup menu fitur' : 'Buka menu fitur'}
            aria-expanded={menuTerbuka}
            data-terbuka={menuTerbuka}
            onClick={() => setMenuTerbuka((v) => !v)}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="sapaan-logo"
          aria-label="Harapan Indah — kembali ke atas"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <svg
            className="sapaan-logo-svg"
            viewBox="0 0 484 440"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="0" y="0" width="19" height="440" />
            <rect x="18" y="214" width="173" height="12" />
            <polygon points="189,84 293,0 293,440 189,440" />
            <polygon points="380,84 484,0 484,440 380,440" />
          </svg>
        </button>

        <div className="sapaan-kanan">
          {akun ? (
            <>
              <span className="sapaan-akun">{akun.nama}</span>
              <span className="sapaan-pemisah" aria-hidden="true" />
              <button type="button" className="sapaan-link" onClick={keluar}>
                Log out
              </button>
            </>
          ) : (
            <button type="button" className="sapaan-link" onClick={() => setBukaAuth(true)}>
              Log in
            </button>
          )}
        </div>

        {menuTerbuka && (
          <nav className="sapaan-drawer" aria-label="Daftar fitur">
            {NAV_FITUR.map((item) => (
              <button
                key={item.id}
                type="button"
                className="sapaan-link sapaan-drawer-link"
                onClick={() => pilih(item.id)}
                onFocus={'siapkan' in item ? item.siapkan : undefined}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </div>

      {bukaAuth &&
        createPortal(
          <div
            className="sapaan-modal-backdrop"
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) setBukaAuth(false)
            }}
          >
            <div className="sapaan-modal-box" role="dialog" aria-modal="true" aria-label="Masuk akun">
              <PanelAuth
                judul="Masuk ke Harapan Indah"
                deskripsi="Pilih namamu langsung atau masuk dengan akun sendiri."
                bisaBatal
                onSelesai={() => setBukaAuth(false)}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
