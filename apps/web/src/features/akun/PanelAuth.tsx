import { useId, useState, type FormEvent } from 'react'
import { usePengguna } from './usePengguna'
import './PanelAuth.css'

type ModeAuth = 'masuk' | 'daftar'

export function PanelAuth({
  judul = 'Masuk ke Harkonnen',
  deskripsi,
  bisaBatal = false,
  onSelesai,
}: {
  judul?: string
  deskripsi?: string
  bisaBatal?: boolean
  onSelesai: () => void
}) {
  const id = useId()
  const { modeFirebase, masukAkun, daftarAkun } = usePengguna()
  const [mode, setMode] = useState<ModeAuth>('masuk')
  const [username, setUsername] = useState('')
  const [nama, setNama] = useState('')
  const [sandi, setSandi] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [memuat, setMemuat] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (memuat) return
    setError(null)
    setMemuat(true)
    try {
      const hasil =
        mode === 'masuk'
          ? await masukAkun({ username, sandi })
          : await daftarAkun({ username, nama, sandi })
      if (!hasil.ok) {
        setError(hasil.pesan)
        return
      }
      setUsername('')
      setNama('')
      setSandi('')
      onSelesai()
    } finally {
      setMemuat(false)
    }
  }

  return (
    <section className="auth-panel" aria-labelledby={`${id}-judul`}>
      {bisaBatal && (
        <button type="button" className="text-button auth-panel-close" onClick={onSelesai}>
          Batal
        </button>
      )}

      <div className="auth-panel-head">
        <h3 id={`${id}-judul`} className="auth-panel-title">
          {judul}
        </h3>
        {deskripsi && <p className="auth-panel-sub">{deskripsi}</p>}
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

      <form className="auth-panel-form" onSubmit={(e) => void submit(e)}>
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
            placeholder={modeFirebase ? 'Minimal 6 karakter' : 'Minimal 4 karakter'}
            autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
          />
        </label>

        {error && <p className="auth-panel-error">{error}</p>}

        <div className="auth-panel-actions">
          <button type="submit" className="button button-primary button-small" disabled={memuat}>
            {memuat ? 'Memproses…' : mode === 'masuk' ? 'Masuk akun' : 'Daftar & masuk'}
          </button>
        </div>
      </form>
    </section>
  )
}
