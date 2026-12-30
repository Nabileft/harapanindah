import { useId, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { PanelAuth } from '../akun/PanelAuth'
import { adalahAdmin, adalahAkun, bisaKelolaData, usePengguna, type Akun } from '../akun/usePengguna'
import { circle } from '../dashboard/data/circle'
import { angka, labelSiklus, rupiah, sisaHari, tanggalPendek } from './format'
import { DAFTAR_LAYANAN, warnaLayanan } from './layanan'
import {
  bulanTagihanPertama,
  keadaan,
  kunciBulan,
  porsi,
  ringkasan,
  selisihHari,
  statusAnggota,
  urutkan,
} from './periode'
import type { Langganan as Item, Siklus } from './types'
import type { LanggananBaru, LanggananStore } from './useLangganan'
import './Langganan.css'

function inisial(nama: string): string {
  const huruf = nama.trim().replace(/^[^a-zA-Z0-9]+/, '')
  return (huruf[0] ?? nama[0] ?? '?').toUpperCase()
}

export function Langganan({ store }: { store: LanggananStore }) {
  const { items, tambah, hapus, tandaiBayar, tersimpan } = store
  const { akun } = usePengguna()
  const [hariIni] = useState(() => new Date())
  const [menambah, setMenambah] = useState(false)
  const [tampilLogin, setTampilLogin] = useState(false)

  const urut = useMemo(() => urutkan(items, hariIni), [items, hariIni])
  const total = ringkasan(items, hariIni)
  const sisaTerdekat = total.terdekat ? selisihHari(hariIni, total.terdekat.tanggal) : 0

  const bukaTambah = () => {
    if (!akun) {
      setTampilLogin(true)
      return
    }
    setTampilLogin(false)
    setMenambah(true)
  }

  return (
    <div className="lg">
      <div className="lg-head">
        <p className="lg-lede">
          Langganan yang kita bayar bareng. Hanya pemilik akun langganan yang bisa menandai teman sudah bayar atau
          menghapusnya.
        </p>
        <button
          type="button"
          className="button button-primary"
          onClick={bukaTambah}
          disabled={menambah && Boolean(akun)}
        >
          Tambah langganan
        </button>
      </div>

      {!akun && tampilLogin && (
        <PanelAuth
          judul="Masuk untuk mengelola Langganan"
          deskripsi="Akun yang masuk otomatis menjadi pemilik saat menambah langganan baru."
          bisaBatal
          onSelesai={() => setTampilLogin(false)}
        />
      )}

      {!akun && !tampilLogin && (
        <p className="lg-lock-banner">
          Mode lihat saja.{' '}
          <button type="button" className="text-button" onClick={() => setTampilLogin(true)}>
            Masuk akun
          </button>{' '}
          untuk menambah langganan atau menandai pembayaran.
        </p>
      )}

      <dl className="lg-stats">
        <div>
          <dt>Total per bulan</dt>
          <dd>{rupiah(total.perBulan)}</dd>
        </div>
        <div>
          <dt>Belum bayar</dt>
          <dd>{total.belumBayar} tagihan</dd>
        </div>
        <div>
          <dt>Jatuh tempo terdekat</dt>
          {total.terdekat ? (
            <dd>
              {total.terdekat.item.layanan}, {tanggalPendek(total.terdekat.tanggal)}
              <span className="lg-tempo lg-stat-note" data-state={keadaanTanggal(sisaTerdekat)}>
                {sisaHari(sisaTerdekat)}
              </span>
            </dd>
          ) : (
            <dd>Belum ada</dd>
          )}
        </div>
      </dl>

      {akun && menambah && (
        <FormLangganan
          akun={akun}
          hariIni={hariIni}
          onBatal={() => setMenambah(false)}
          onSimpan={(baru) => {
            tambah(baru)
            setMenambah(false)
          }}
        />
      )}

      {items.length === 0 ? (
        <p className="lg-empty">Belum ada langganan. Tambahkan yang kalian bayar bareng, misalnya Netflix atau Spotify.</p>
      ) : (
        <ul className="lg-list">
          {urut.map((item) => (
            <Baris
              key={item.id}
              item={item}
              akun={akun}
              hariIni={hariIni}
              onBayar={tandaiBayar}
              onHapus={hapus}
            />
          ))}
        </ul>
      )}

      {!tersimpan && (
        <p className="form-error">Perubahan belum tersimpan karena browser ini tidak mengizinkan penyimpanan.</p>
      )}
    </div>
  )
}

/** Warna tanggal: merah kalau sudah lewat, kuning kalau tinggal 3 hari atau kurang. */
const keadaanTanggal = (selisih: number) => (selisih < 0 ? 'telat' : selisih <= 3 ? 'dekat' : 'normal')

function Baris({
  item,
  akun,
  hariIni,
  onBayar,
  onHapus,
}: {
  item: Item
  akun: Akun | null
  hariIni: Date
  onBayar: (id: string, nama: string, kunci: string) => void
  onHapus: (id: string) => void
}) {
  const [konfirmasi, setKonfirmasi] = useState(false)
  const k = keadaan(item, hariIni)
  const { perOrang } = porsi(item)
  const selisih = selisihHari(hariIni, k.periode.jatuhTempo)
  const keadaanTempo = k.lunasSemua ? 'lunas' : keadaanTanggal(selisih)
  const teksTempo = k.lunasSemua
    ? `Lunas, berikutnya ${tanggalPendek(k.periode.berikutnya)}`
    : `Jatuh tempo ${tanggalPendek(k.periode.jatuhTempo)}, ${sisaHari(selisih)}`

  const bisaKelola = bisaKelolaData(akun, item.pemilik)
  const bisaHapus = Boolean(akun) && (bisaKelola || Boolean(item.contoh))

  return (
    <li className="lg-row" style={{ '--warna': item.warna } as CSSProperties}>
      <div className="lg-title">
        <h3 className="lg-name">
          <span className="lg-dot" aria-hidden="true" />
          {item.layanan}
        </h3>
        {item.contoh && <span className="chip">Contoh</span>}
      </div>

      <p className="lg-price">
        {rupiah(item.harga)}
        <span>/{labelSiklus[item.siklus]}</span>
      </p>

      <p className="lg-meta">
        <span>{item.anggota.length > 1 ? `${rupiah(perOrang)} per orang` : 'Langganan pribadi'}</span>
        <span className="lg-tempo" data-state={keadaanTempo}>
          {teksTempo}
        </span>
      </p>

      <ul className="lg-members" aria-label={`Yang ikut ${item.layanan}`}>
        {item.anggota.map((nama) => {
          const status = statusAnggota(item, nama, k.periode, hariIni)
          if (status === 'pemilik') {
            return (
              <li key={nama}>
                <span className="member member-pemilik">
                  {nama}
                  <span className="member-note">pemilik</span>
                </span>
              </li>
            )
          }
          const keterangan = status === 'lunas' ? 'sudah bayar' : status === 'telat' ? 'telat bayar' : 'belum bayar'
          return (
            <li key={nama}>
              <button
                type="button"
                className="member"
                data-status={status}
                aria-pressed={status === 'lunas'}
                disabled={!bisaKelola}
                aria-label={`${nama}, ${keterangan}`}
                onClick={() => onBayar(item.id, nama, k.periode.kunci)}
              >
                {status === 'lunas' && <CheckIcon />}
                {nama}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="lg-actions">
        {k.penagihan.length > 0 && (
          <p className="lg-progress">
            {k.sudahBayar}/{k.penagihan.length} sudah bayar ke {item.pemilik}
          </p>
        )}
        {bisaHapus ? (
          konfirmasi ? (
            <div className="lg-confirm">
              <span>Hapus {item.layanan}?</span>
              <button type="button" className="button button-danger button-small" onClick={() => onHapus(item.id)}>
                Hapus
              </button>
              <button type="button" className="button button-quiet button-small" onClick={() => setKonfirmasi(false)}>
                Batal
              </button>
            </div>
          ) : (
            <button type="button" className="text-button" onClick={() => setKonfirmasi(true)}>
              Hapus
            </button>
          )
        ) : (
          <p className="lg-lock-note">Hanya {item.pemilik} yang bisa menandai bayar</p>
        )}
      </div>
    </li>
  )
}

const LAINNYA = 'Lainnya'
const bulanPanjang = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })

function FormLangganan({
  akun,
  hariIni,
  onBatal,
  onSimpan,
}: {
  akun: Akun
  hariIni: Date
  onBatal: () => void
  onSimpan: (baru: LanggananBaru) => void
}) {
  const id = useId()
  const isAdmin = adalahAdmin(akun)
  const [pemilikPilihan, setPemilikPilihan] = useState(akun.nama)
  const pemilik = isAdmin ? pemilikPilihan : akun.nama
  const semua = useMemo(() => {
    const dasar = circle.members.map((m) => m.name)
    return dasar.some((n) => adalahAkun(akun, n)) ? dasar : [...dasar, akun.nama]
  }, [akun])
  const [pilihan, setPilihan] = useState<string>(DAFTAR_LAYANAN[0].nama)
  const [namaLain, setNamaLain] = useState('')
  const [harga, setHarga] = useState('')
  const [siklus, setSiklus] = useState<Siklus>(1)
  const [tanggal, setTanggal] = useState(hariIni.getDate())
  const [anggota, setAnggota] = useState<string[]>(semua)

  const pertama = bulanTagihanPertama(tanggal, hariIni)
  const [bulanTagihan, setBulanTagihan] = useState(pertama)
  const bulanDipakai = siklus === 1 ? pertama : Math.max(bulanTagihan, pertama)

  const layanan = pilihan === LAINNYA ? namaLain.trim() : pilihan
  const nilai = Number(harga) || 0
  const ikut = semua.filter((nama) => nama === pemilik || anggota.includes(nama))
  const perOrang = Math.floor(nilai / Math.max(1, ikut.length))
  const kurang = [!layanan && 'nama layanan', nilai <= 0 && 'harga'].filter(Boolean)

  const toggleAnggota = (nama: string) =>
    setAnggota((list) => (list.includes(nama) ? list.filter((n) => n !== nama) : [...list, nama]))

  function submit(event: FormEvent) {
    event.preventDefault()
    if (kurang.length > 0) return
    onSimpan({
      layanan,
      warna: warnaLayanan(layanan),
      harga: nilai,
      siklus,
      tanggal,
      mulai: kunciBulan(bulanDipakai),
      pemilik,
      anggota: ikut,
    })
  }

  return (
    <form className="lg-form" onSubmit={submit} aria-labelledby={`${id}-judul`}>
      <h3 id={`${id}-judul`} className="lg-form-title">
        Langganan baru
      </h3>

      <div className="lg-form-grid">
        <label className="field" htmlFor={`${id}-layanan`}>
          <span className="field-label">Layanan</span>
          <select id={`${id}-layanan`} value={pilihan} onChange={(e) => setPilihan(e.target.value)}>
            {DAFTAR_LAYANAN.map((l) => (
              <option key={l.nama} value={l.nama}>
                {l.nama}
              </option>
            ))}
            <option value={LAINNYA}>Lainnya (isi sendiri)</option>
          </select>
        </label>

        {pilihan === LAINNYA && (
          <label className="field" htmlFor={`${id}-nama`}>
            <span className="field-label">Nama layanan</span>
            <input
              id={`${id}-nama`}
              value={namaLain}
              onChange={(e) => setNamaLain(e.target.value)}
              maxLength={40}
              placeholder="Misal: Apple Music"
              autoComplete="off"
            />
          </label>
        )}

        <label className="field" htmlFor={`${id}-harga`}>
          <span className="field-label">Harga total</span>
          <span className="lg-money">
            <span aria-hidden="true">Rp</span>
            <input
              id={`${id}-harga`}
              inputMode="numeric"
              value={nilai ? angka(nilai) : ''}
              onChange={(e) => setHarga(e.target.value.replace(/\D/g, '').slice(0, 9))}
              placeholder="186.000"
              autoComplete="off"
            />
          </span>
        </label>

        <label className="field" htmlFor={`${id}-siklus`}>
          <span className="field-label">Siklus</span>
          <select id={`${id}-siklus`} value={siklus} onChange={(e) => setSiklus(Number(e.target.value) as Siklus)}>
            <option value={1}>Bulanan</option>
            <option value={3}>3 bulanan</option>
            <option value={12}>Tahunan</option>
          </select>
        </label>

        <label className="field" htmlFor={`${id}-tanggal`}>
          <span className="field-label">Jatuh tempo tanggal</span>
          <select id={`${id}-tanggal`} value={tanggal} onChange={(e) => setTanggal(Number(e.target.value))}>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        {siklus !== 1 && (
          <label className="field" htmlFor={`${id}-bulan`}>
            <span className="field-label">Tagihan berikutnya</span>
            <select id={`${id}-bulan`} value={bulanDipakai} onChange={(e) => setBulanTagihan(Number(e.target.value))}>
              {Array.from({ length: siklus }, (_, i) => pertama + i).map((indeks) => (
                <option key={indeks} value={indeks}>
                  {bulanPanjang.format(new Date(Math.floor(indeks / 12), indeks % 12, 1))}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="field">
          <span className="field-label">Pemilik akun</span>
          {isAdmin ? (
            <select
              value={pemilikPilihan}
              onChange={(e) => setPemilikPilihan(e.target.value)}
              aria-label="Pemilik akun"
            >
              {semua.map((nama) => (
                <option key={nama} value={nama}>
                  {nama}
                </option>
              ))}
            </select>
          ) : (
            <div className="lg-owner-lock" aria-label={`Pemilik akun ${pemilik} (akun aktif)`}>
              <span className="lg-owner-avatar" aria-hidden="true">
                {inisial(pemilik)}
              </span>
              <strong className="lg-owner-name">{pemilik}</strong>
              <span className="lg-owner-tag">Akun kamu</span>
            </div>
          )}
        </div>
      </div>

      <fieldset className="lg-fieldset">
        <legend className="field-label">Yang ikut patungan</legend>
        <ul className="lg-members">
          {semua.map((nama) => {
            const isPemilik = nama === pemilik
            const dipilih = isPemilik || anggota.includes(nama)
            return (
              <li key={nama}>
                <button
                  type="button"
                  className="member"
                  data-status={dipilih ? 'lunas' : 'belum'}
                  aria-pressed={dipilih}
                  disabled={isPemilik}
                  onClick={() => toggleAnggota(nama)}
                >
                  {dipilih && <CheckIcon />}
                  {nama}
                  {isPemilik && <span className="member-note">pemilik</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </fieldset>

      <p className="lg-form-summary">
        {kurang.length > 0
          ? `Masih perlu: ${kurang.join(', ')}.`
          : ikut.length > 1
            ? `${rupiah(perOrang)} per orang, dibagi rata ${ikut.length} orang.`
            : 'Hanya pemilik akun, jadi dicatat sebagai langganan pribadi.'}
      </p>

      <div className="actions">
        <button type="submit" className="button button-primary" disabled={kurang.length > 0}>
          Simpan langganan
        </button>
        <button type="button" className="button button-quiet" onClick={onBatal}>
          Batal
        </button>
      </div>
    </form>
  )
}

function CheckIcon() {
  return (
    <svg
      width="0.95em"
      height="0.95em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}
