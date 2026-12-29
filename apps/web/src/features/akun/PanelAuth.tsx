import { useId, useState, type FormEvent } from 'react'
import { circle } from '../dashboard/data/circle'
import { usePengguna } from './usePengguna'
import './PanelAuth.css'

type ModeAuth = 'masuk' | 'daftar'

function inisial(nama: string): string {
  const huruf = nama.trim().replace(/^[^a-zA-Z0-9]+/, '')
  return (huruf[0] ?? nama[0] ?? '?').toUpperCase()
}

export function PanelAuth({
  judul = 'Masuk untuk mengelola data',
  deskripsi = 'Pilih namamu langsung atau pakai akun sendiri.',
  bisaBatal = false,
  onSelesai,
}: {
  judul?: string
  deskripsi?: string
  bisaBatal?: boolean
  onSelesai: () => void
}) {
  const id = useId()
  const { masukAnggota, masukAkun, daftarAkun } = usePengguna()
  const [mode, setMode] = useState<ModeAuth>('masuk')
  const [username, setUsername] = useState('')
  const [nama, setNama] = useState('')
  const [sandi, setSandi] = useState('')
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const hasil =
      mode === 'masuk' ? masukAkun({ username, sandi }) : daftarAkun({ username, nama, sandi })
    if (!hasil.ok) {
      setError(hasil.pesan)
      return
    }
    setUsername('')
    setNama('')
    setSandi('')
    onSelesai()
  }

  return (
    <section className="auth-panel" aria-labelledby={`${id}-judul`}>
      <div className="auth-panel-head">
        <div>
          <h3 id={`${id}-judul`} className="auth-panel-title">
            {judul}
          </h3>
          <p className="auth-panel-sub">{deskripsi}</p>
        </div>
        {bisaBatal && (
          <button type="button" className="text-button" onClick={onSelesai}>
            Batal
          </button>
        )}
      </div>

      <div>
        <p className="auth-panel-label">Masuk cepat sebagai anggota</p>
        <ul className="auth-panel-quick">
          {circle.members.map((anggota) => (
            <li key={anggota.name}>
              <button
                type="button"
                className="auth-panel-quick-btn"
                onClick={() => {
                  masukAnggota(anggota.name)
                  onSelesai()
                }}
              >
                <span className="auth-panel-avatar" aria-hidden="true">
                  {inisial(anggota.name)}
                </span>
                {anggota.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="auth-panel-divider" aria-hidden="true">
        <span>atau pakai akun sendiri</span>
      </div>

      <div className="auth-panel-modes" role="tablist" aria-label="Pilih masuk atau daftar">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'masuk'}
          className="auth-panel-mode"
          data-aktif={mode === 'masuk'}
          onClick={() => {
            setMode('masuk')
            setError(null)
          }}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'daftar'}
          className="auth-panel-mode"
          data-aktif={mode === 'daftar'}
          onClick={() => {
            setMode('daftar')
            setError(null)
          }}
        >
          Daftar akun
        </button>
      </div>

      <form className="auth-panel-form" onSubmit={submit}>
        <label className="auth-panel-field" htmlFor={`${id}-user`}>
          <span>Username</span>
          <input
            id={`${id}-user`}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="misal: nabil_hi"
            autoComplete="username"
          />
        </label>

        {mode === 'daftar' && (
          <label className="auth-panel-field" htmlFor={`${id}-nama`}>
            <span>Nama tampilan</span>
            <input
              id={`${id}-nama`}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="misal: Nabil"
              autoComplete="name"
            />
          </label>
        )}

        <label className="auth-panel-field" htmlFor={`${id}-sandi`}>
          <span>Kata sandi</span>
          <input
            id={`${id}-sandi`}
            type="password"
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            placeholder="Minimal 4 karakter"
            autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
          />
        </label>

        {error && <p className="auth-panel-error">{error}</p>}

        <div className="auth-panel-actions">
          <button type="submit" className="button button-primary button-small">
            {mode === 'masuk' ? 'Masuk akun' : 'Daftar & masuk'}
          </button>
        </div>
      </form>
    </section>
  )
}
