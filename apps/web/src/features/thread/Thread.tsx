import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { usePengguna } from '../akun/usePengguna'
import { circle } from '../dashboard/data/circle'
import { rupiah } from '../langganan/format'
import type { MemoriesStore } from '../peta/useMemories'
import { MAKS_MEDIA_KIRIMAN, siapkanMedia, type MediaSiap } from './mediaStorage'
import type { Kiriman } from './types'
import type { MediaUrlEntry, ThreadStore } from './useThread'
import './Thread.css'

type Filter = 'semua' | 'obrolan' | 'aktivitas'
type ModeAuth = 'masuk' | 'daftar'
type FotoBesar = { src: string; nama: string }

const MAKS_KARAKTER = 280
const tanggalSingkat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })

function waktuRelatif(ms: number, sekarang: number): string {
  const detik = Math.max(0, Math.floor((sekarang - ms) / 1000))
  if (detik < 60) return 'Baru saja'
  const menit = Math.floor(detik / 60)
  if (menit < 60) return `${menit} mnt`
  const jam = Math.floor(menit / 60)
  if (jam < 24) return `${jam} jam`
  const hari = Math.floor(jam / 24)
  if (hari < 7) return `${hari} hr`
  return tanggalSingkat.format(new Date(ms))
}

function inisial(nama: string): string {
  const huruf = nama.trim().replace(/^[^a-zA-Z0-9]+/, '')
  return (huruf[0] ?? nama[0] ?? '?').toUpperCase()
}

export function Thread({
  store,
  kenangan,
  onBukaFitur,
}: {
  store: ThreadStore
  kenangan: MemoriesStore
  onBukaFitur: (id: string) => void
}) {
  const { akun, keluar } = usePengguna()
  const { posts, mediaUrls, kirim, balas, suka, hapus, hapusBalasan, tersimpan } = store
  const [filter, setFilter] = useState<Filter>('semua')
  const [gantiAkun, setGantiAkun] = useState(false)
  const [terbukaBalasan, setTerbukaBalasan] = useState<Record<string, boolean>>({})
  const [fotoBesar, setFotoBesar] = useState<FotoBesar | null>(null)
  const [sekarang] = useState(() => Date.now())
  const authRef = useRef<HTMLDivElement>(null)

  const tampilPanelAuth = !akun || gantiAkun

  useEffect(() => {
    if (!fotoBesar) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setFotoBesar(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fotoBesar])

  const fokusAuth = () => {
    setGantiAkun(true)
    requestAnimationFrame(() => authRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  const daftarTampil = useMemo(() => {
    if (filter === 'obrolan') return posts.filter((p) => !p.aktivitas)
    if (filter === 'aktivitas') return posts.filter((p) => Boolean(p.aktivitas))
    return posts
  }, [posts, filter])

  const jumlahAktivitas = useMemo(() => posts.filter((p) => Boolean(p.aktivitas)).length, [posts])
  const jumlahObrolan = posts.length - jumlahAktivitas

  return (
    <div className="th">
      <div className="th-head">
        <p className="th-lede">
          Obrolan singkat ala Twitter/Threads. Foto baru di Jejak Kita dan yang sudah bayar Langganan otomatis muncul di
          sini.
        </p>

        {akun ? (
          <div className="th-akun-bar">
            <span className="th-avatar th-avatar-kecil" aria-hidden="true">
              {inisial(akun.nama)}
            </span>
            <span className="th-akun-handle">@{akun.username}</span>
            <button
              type="button"
              className="button button-quiet button-small"
              onClick={() => setGantiAkun((v) => !v)}
            >
              {gantiAkun ? 'Tutup' : 'Ganti akun'}
            </button>
            <button
              type="button"
              className="button button-quiet button-small"
              onClick={() => {
                keluar()
                setGantiAkun(false)
              }}
            >
              Keluar
            </button>
          </div>
        ) : (
          <button type="button" className="button button-primary" onClick={fokusAuth}>
            Masuk
          </button>
        )}
      </div>

      {tampilPanelAuth && (
        <div ref={authRef}>
          <PanelAuth bisaBatal={Boolean(akun)} onSelesai={() => setGantiAkun(false)} />
        </div>
      )}

      {akun && <Komposer akun={akun} onKirim={(isi, lampiran) => kirim(isi, akun, lampiran)} />}

      <div className="th-tabs" role="tablist" aria-label="Filter kiriman">
        {(
          [
            ['semua', `Semua (${posts.length})`],
            ['obrolan', `Obrolan (${jumlahObrolan})`],
            ['aktivitas', `Aktivitas (${jumlahAktivitas})`],
          ] as const
        ).map(([kunci, label]) => (
          <button
            key={kunci}
            type="button"
            role="tab"
            aria-selected={filter === kunci}
            className="th-tab"
            data-aktif={filter === kunci}
            onClick={() => setFilter(kunci)}
          >
            {label}
          </button>
        ))}
      </div>

      {daftarTampil.length === 0 ? (
        <p className="th-empty">
          {filter === 'aktivitas'
            ? 'Belum ada aktivitas otomatis. Upload foto di Jejak Kita atau tandai lunas di Langganan.'
            : 'Belum ada kiriman. Tulis obrolan pertama kalian.'}
        </p>
      ) : (
        <ul className="th-feed">
          {daftarTampil.map((post) => (
            <KartuKiriman
              key={post.id}
              post={post}
              mediaUrls={mediaUrls}
              sekarang={sekarang}
              akunUsername={akun?.username ?? null}
              kenangan={kenangan}
              tampilBalasan={terbukaBalasan[post.id] ?? post.balasan.length > 0}
              onToggleBalasan={() =>
                setTerbukaBalasan((map) => ({
                  ...map,
                  [post.id]: !(map[post.id] ?? post.balasan.length > 0),
                }))
              }
              onSuka={() => {
                if (!akun) {
                  fokusAuth()
                  return
                }
                suka(post.id, akun.username)
              }}
              onBalas={(isi) => {
                if (!akun) {
                  fokusAuth()
                  return
                }
                balas(post.id, isi, akun)
                setTerbukaBalasan((map) => ({ ...map, [post.id]: true }))
              }}
              onHapus={() => hapus(post.id)}
              onHapusBalasan={(balasanId) => hapusBalasan(post.id, balasanId)}
              onBukaFoto={setFotoBesar}
              onBukaFitur={onBukaFitur}
              onPerluLogin={fokusAuth}
            />
          ))}
        </ul>
      )}

      {!tersimpan && (
        <p className="form-error">Perubahan belum tersimpan karena browser ini tidak mengizinkan penyimpanan.</p>
      )}
      <p className="form-note">
        Untuk sementara akun, kiriman, foto, dan video Thread disimpan di browser ini saja (teks di localStorage,
        media di IndexedDB). Setelah tersambung ke Firebase, semua anggota melihat dan membalas di feed yang sama.
      </p>

      {fotoBesar && (
        <div
          className="th-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={fotoBesar.nama}
          onClick={() => setFotoBesar(null)}
        >
          <button
            type="button"
            className="th-lightbox-close"
            aria-label="Tutup foto"
            onClick={() => setFotoBesar(null)}
          >
            ×
          </button>
          <img src={fotoBesar.src} alt={fotoBesar.nama} onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  )
}

function PanelAuth({ bisaBatal, onSelesai }: { bisaBatal: boolean; onSelesai: () => void }) {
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
    <section className="th-auth" aria-labelledby={`${id}-judul`}>
      <div className="th-auth-head">
        <div>
          <h3 id={`${id}-judul`} className="th-auth-title">
            Masuk untuk ikut menulis
          </h3>
          <p className="th-auth-sub">Pilih namamu langsung atau pakai akun sendiri.</p>
        </div>
        {bisaBatal && (
          <button type="button" className="text-button" onClick={onSelesai}>
            Batal
          </button>
        )}
      </div>

      <div className="th-quick">
        <p className="th-label">Masuk cepat sebagai anggota</p>
        <ul className="th-quick-list">
          {circle.members.map((anggota) => (
            <li key={anggota.name}>
              <button
                type="button"
                className="th-quick-btn"
                onClick={() => {
                  masukAnggota(anggota.name)
                  onSelesai()
                }}
              >
                <span className="th-avatar th-avatar-mini" aria-hidden="true">
                  {inisial(anggota.name)}
                </span>
                {anggota.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="th-divider" aria-hidden="true">
        <span>atau pakai akun sendiri</span>
      </div>

      <div className="th-auth-modes" role="tablist" aria-label="Pilih masuk atau daftar">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'masuk'}
          className="th-mode-btn"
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
          className="th-mode-btn"
          data-aktif={mode === 'daftar'}
          onClick={() => {
            setMode('daftar')
            setError(null)
          }}
        >
          Daftar akun
        </button>
      </div>

      <form className="th-auth-form" onSubmit={submit}>
        <label className="th-field" htmlFor={`${id}-user`}>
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
          <label className="th-field" htmlFor={`${id}-nama`}>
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

        <label className="th-field" htmlFor={`${id}-sandi`}>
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

        {error && <p className="th-error">{error}</p>}

        <div className="th-auth-actions">
          <button type="submit" className="button button-primary button-small">
            {mode === 'masuk' ? 'Masuk akun' : 'Daftar & masuk'}
          </button>
        </div>
      </form>
    </section>
  )
}

function Komposer({
  akun,
  onKirim,
}: {
  akun: { username: string; nama: string }
  onKirim: (isi: string, lampiran: MediaSiap[]) => Promise<Kiriman | null>
}) {
  const [isi, setIsi] = useState('')
  const [lampiran, setLampiran] = useState<MediaSiap[]>([])
  const [memproses, setMemproses] = useState(false)
  const [mengirim, setMengirim] = useState(false)
  const [errorMedia, setErrorMedia] = useState<string | null>(null)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const lampiranRef = useRef<MediaSiap[]>([])
  const bersih = isi.trim()
  const bisaKirim = (bersih.length > 0 || lampiran.length > 0) && !memproses && !mengirim

  useEffect(() => {
    lampiranRef.current = lampiran
  }, [lampiran])

  useEffect(
    () => () => {
      for (const item of lampiranRef.current) URL.revokeObjectURL(item.previewUrl)
    },
    [],
  )

  const sesuaikanTinggi = () => {
    const el = areaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`
  }

  const pilihFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return

    setErrorMedia(null)
    const sisaSlot = MAKS_MEDIA_KIRIMAN - lampiranRef.current.length
    if (sisaSlot <= 0) {
      setErrorMedia(`Maksimal ${MAKS_MEDIA_KIRIMAN} foto/video dalam satu kiriman.`)
      return
    }

    const dipilih = files.slice(0, sisaSlot)
    if (files.length > sisaSlot) {
      setErrorMedia(`Hanya ${sisaSlot} file pertama yang ditambahkan (maks. ${MAKS_MEDIA_KIRIMAN}).`)
    }

    setMemproses(true)
    const baru: MediaSiap[] = []
    for (const file of dipilih) {
      try {
        baru.push(await siapkanMedia(file))
      } catch (err) {
        setErrorMedia(err instanceof Error ? err.message : 'Gagal membaca file media.')
      }
    }
    if (baru.length > 0) {
      setLampiran((list) => [...list, ...baru])
    }
    setMemproses(false)
  }

  const hapusDraft = (id: string) => {
    setLampiran((list) => {
      const target = list.find((item) => item.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return list.filter((item) => item.id !== id)
    })
  }

  const kirimSekarang = async () => {
    if (!bisaKirim) return
    setMengirim(true)
    setErrorMedia(null)
    try {
      const hasil = await onKirim(bersih, lampiran)
      if (hasil) {
        for (const item of lampiran) URL.revokeObjectURL(item.previewUrl)
        setLampiran([])
        setIsi('')
        if (areaRef.current) areaRef.current.style.height = 'auto'
      }
    } catch {
      setErrorMedia('Gagal menyimpan foto/video di browser ini.')
    } finally {
      setMengirim(false)
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void kirimSekarang()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      void kirimSekarang()
    }
  }

  return (
    <form className="th-composer" onSubmit={onSubmit}>
      <span className="th-avatar" aria-hidden="true">
        {inisial(akun.nama)}
      </span>
      <div className="th-composer-body">
        <p className="th-composer-who">
          <strong>{akun.nama}</strong> <span>@{akun.username}</span>
        </p>
        <textarea
          ref={areaRef}
          rows={2}
          maxLength={MAKS_KARAKTER}
          value={isi}
          onChange={(e) => {
            setIsi(e.target.value)
            sesuaikanTinggi()
          }}
          onKeyDown={onKeyDown}
          placeholder="Lagi ada cerita apa hari ini?"
          aria-label="Tulis kiriman baru"
        />

        {lampiran.length > 0 && (
          <ul className="th-composer-media" aria-label="Lampiran terpilih">
            {lampiran.map((item) => (
              <li key={item.id}>
                {item.jenis === 'foto' ? (
                  <img src={item.previewUrl} alt={item.nama} />
                ) : (
                  <>
                    <video src={item.previewUrl} muted playsInline preload="metadata" />
                    <span className="th-media-badge">Video</span>
                  </>
                )}
                <button
                  type="button"
                  className="th-media-remove"
                  aria-label={`Hapus ${item.nama}`}
                  onClick={() => hapusDraft(item.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {errorMedia && <p className="th-media-error">{errorMedia}</p>}

        <div className="th-composer-foot">
          <div className="th-composer-tools">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              multiple
              hidden
              onChange={(e) => void pilihFile(e)}
            />
            <button
              type="button"
              className="th-media-pick"
              disabled={lampiran.length >= MAKS_MEDIA_KIRIMAN || memproses || mengirim}
              onClick={() => fileRef.current?.click()}
            >
              <MediaIcon />
              <span>{memproses ? 'Memproses…' : 'Foto / Video'}</span>
            </button>
          </div>

          <div className="th-composer-submit">
            <span className="th-count">
              {isi.length}/{MAKS_KARAKTER}
            </span>
            <button type="submit" className="button button-primary button-small" disabled={!bisaKirim}>
              {mengirim ? 'Mengirim…' : 'Kirim'}
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}

function KartuKiriman({
  post,
  mediaUrls,
  sekarang,
  akunUsername,
  kenangan,
  tampilBalasan,
  onToggleBalasan,
  onSuka,
  onBalas,
  onHapus,
  onHapusBalasan,
  onBukaFoto,
  onBukaFitur,
  onPerluLogin,
}: {
  post: Kiriman
  mediaUrls: Record<string, MediaUrlEntry>
  sekarang: number
  akunUsername: string | null
  kenangan: MemoriesStore
  tampilBalasan: boolean
  onToggleBalasan: () => void
  onSuka: () => void
  onBalas: (isi: string) => void
  onHapus: () => void
  onHapusBalasan: (balasanId: string) => void
  onBukaFoto: (foto: FotoBesar) => void
  onBukaFitur: (id: string) => void
  onPerluLogin: () => void
}) {
  const [konfirmasi, setKonfirmasi] = useState(false)
  const [teksBalas, setTeksBalas] = useState('')
  const sudahDisukai = akunUsername ? post.disukaiOleh.includes(akunUsername) : false
  const milikSendiri = akunUsername !== null && post.penulis.username === akunUsername
  const adaGaris = tampilBalasan && (post.balasan.length > 0 || akunUsername !== null)

  const mediaSiapTampil = (post.media ?? []).filter((item) => Boolean(mediaUrls[item.id]))

  const submitBalas = (event: FormEvent) => {
    event.preventDefault()
    if (!teksBalas.trim()) return
    onBalas(teksBalas)
    setTeksBalas('')
  }

  return (
    <li className="th-post">
      <div className="th-rail">
        <span className="th-avatar" aria-hidden="true">
          {inisial(post.penulis.nama)}
        </span>
        {adaGaris && <span className="th-line" aria-hidden="true" />}
      </div>

      <div className="th-main">
        <header className="th-meta">
          <strong className="th-name">{post.penulis.nama}</strong>
          <span className="th-handle">@{post.penulis.username}</span>
          <span className="th-dot" aria-hidden="true">
            ·
          </span>
          <time className="th-time" dateTime={new Date(post.dibuat).toISOString()}>
            {waktuRelatif(post.dibuat, sekarang)}
          </time>
          {post.aktivitas?.jenis === 'kenangan' && <span className="chip">Jejak Kita</span>}
          {post.aktivitas?.jenis === 'bayar' && (
            <span className="chip th-chip-bayar">
              <span className="th-service-dot" style={{ background: post.aktivitas.warna }} aria-hidden="true" />
              Langganan
            </span>
          )}
          {post.contoh && <span className="chip">Contoh</span>}
        </header>

        {post.isi && <p className="th-text">{post.isi}</p>}

        {mediaSiapTampil.length > 0 && (
          <div className="th-media-grid" data-count={Math.min(mediaSiapTampil.length, 4)}>
            {mediaSiapTampil.map((item) => {
              const urls = mediaUrls[item.id]
              if (item.jenis === 'video') {
                return (
                  <video
                    key={item.id}
                    className="th-media-video"
                    src={urls.src}
                    controls
                    playsInline
                    preload="metadata"
                  />
                )
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  className="th-media-btn"
                  aria-label={`Lihat foto ${item.nama}`}
                  onClick={() => onBukaFoto({ src: urls.src, nama: item.nama })}
                >
                  <img src={urls.thumb ?? urls.src} alt={item.nama} loading="lazy" />
                </button>
              )
            })}
          </div>
        )}

        {post.aktivitas?.jenis === 'kenangan' && (
          <LampiranKenangan
            memoryId={post.aktivitas.memoryId}
            judul={post.aktivitas.judul}
            kota={post.aktivitas.kota}
            jumlahFoto={post.aktivitas.jumlahFoto}
            kenangan={kenangan}
            onBuka={() => onBukaFitur('jejak-kita')}
          />
        )}

        {post.aktivitas?.jenis === 'bayar' && (
          <div className="th-receipt">
            <div className="th-receipt-info">
              <span
                className="th-service-dot"
                style={{ background: post.aktivitas.warna }}
                aria-hidden="true"
              />
              <strong>{post.aktivitas.layanan}</strong>
              <span>·</span>
              <span>{rupiah(post.aktivitas.perOrang)}</span>
              <span>·</span>
              <span>ke {post.aktivitas.pemilik}</span>
            </div>
            <button type="button" className="th-link-btn" onClick={() => onBukaFitur('langganan')}>
              Lihat langganan →
            </button>
          </div>
        )}

        <div className="th-actions">
          <button
            type="button"
            className="th-action"
            data-aktif={sudahDisukai}
            aria-pressed={sudahDisukai}
            aria-label={sudahDisukai ? 'Batal suka' : 'Suka'}
            onClick={onSuka}
          >
            <HeartIcon filled={sudahDisukai} />
            {post.disukaiOleh.length > 0 && <span>{post.disukaiOleh.length}</span>}
          </button>

          <button
            type="button"
            className="th-action"
            aria-expanded={tampilBalasan}
            aria-label="Balas"
            onClick={onToggleBalasan}
          >
            <ReplyIcon />
            {post.balasan.length > 0 && <span>{post.balasan.length}</span>}
          </button>

          {milikSendiri &&
            (konfirmasi ? (
              <span className="th-confirm">
                <span>Hapus?</span>
                <button type="button" className="th-confirm-del" onClick={onHapus}>
                  Ya
                </button>
                <button type="button" className="text-button" onClick={() => setKonfirmasi(false)}>
                  Batal
                </button>
              </span>
            ) : (
              <button type="button" className="th-action th-action-hapus" onClick={() => setKonfirmasi(true)}>
                Hapus
              </button>
            ))}
        </div>

        {tampilBalasan && (
          <div className="th-replies">
            {post.balasan.length > 0 && (
              <ul className="th-reply-list">
                {post.balasan.map((balasan) => (
                  <li key={balasan.id} className="th-reply">
                    <span className="th-avatar th-avatar-kecil" aria-hidden="true">
                      {inisial(balasan.penulis.nama)}
                    </span>
                    <div className="th-reply-body">
                      <p className="th-meta">
                        <strong className="th-name">{balasan.penulis.nama}</strong>
                        <span className="th-handle">@{balasan.penulis.username}</span>
                        <span className="th-dot" aria-hidden="true">
                          ·
                        </span>
                        <time className="th-time" dateTime={new Date(balasan.dibuat).toISOString()}>
                          {waktuRelatif(balasan.dibuat, sekarang)}
                        </time>
                      </p>
                      <p className="th-text">{balasan.isi}</p>
                      {akunUsername === balasan.penulis.username && (
                        <button
                          type="button"
                          className="th-reply-del"
                          onClick={() => onHapusBalasan(balasan.id)}
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {akunUsername ? (
              <form className="th-reply-form" onSubmit={submitBalas}>
                <input
                  value={teksBalas}
                  onChange={(e) => setTeksBalas(e.target.value)}
                  maxLength={MAKS_KARAKTER}
                  placeholder={`Balas @${post.penulis.username}...`}
                  aria-label={`Balas kiriman @${post.penulis.username}`}
                />
                <button type="submit" className="button button-primary button-small" disabled={!teksBalas.trim()}>
                  Balas
                </button>
              </form>
            ) : (
              <button type="button" className="th-link-btn" onClick={onPerluLogin}>
                Masuk untuk membalas →
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  )
}

function LampiranKenangan({
  memoryId,
  judul,
  kota,
  jumlahFoto,
  kenangan,
  onBuka,
}: {
  memoryId: string
  judul: string
  kota?: string
  jumlahFoto: number
  kenangan: MemoriesStore
  onBuka: () => void
}) {
  const memory = kenangan.memories.find((m) => m.id === memoryId)
  const fotoTampil = memory?.foto.slice(0, 3) ?? []

  return (
    <div className="th-attach">
      {fotoTampil.length > 0 && (
        <div className="th-photos" data-count={fotoTampil.length}>
          {fotoTampil.map((foto, idx) => (
            <img key={`${memoryId}-${idx}`} src={foto.thumb} alt="" loading="lazy" />
          ))}
        </div>
      )}
      <div className="th-attach-foot">
        <span className="th-attach-caption">
          {judul}
          {kota ? ` · ${kota}` : ''}
          {jumlahFoto > 0 ? ` · ${jumlahFoto} foto` : ''}
        </span>
        <button type="button" className="th-link-btn" onClick={onBuka}>
          Lihat di peta →
        </button>
      </div>
    </div>
  )
}

function MediaIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-4.5-4.5L6 20" />
    </svg>
  )
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20.5s-7.5-4.7-9.4-9.2C1.2 8 3 4.5 6.8 4.5c2 0 3.7 1.1 5.2 2.9 1.5-1.8 3.2-2.9 5.2-2.9 3.8 0 5.6 3.5 4.2 6.8-1.9 4.5-9.4 9.2-9.4 9.2Z" />
    </svg>
  )
}

function ReplyIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  )
}
