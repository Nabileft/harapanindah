import { useId, useMemo, useState, type FormEvent } from 'react'
import { PanelAuth } from '../akun/PanelAuth'
import { adalahAdmin, adalahAkun, bisaKelolaData, usePengguna, type Akun } from '../akun/usePengguna'
import { circle } from '../dashboard/data/circle'
import { angka, rupiah } from '../langganan/format'
import { porsiItem, rekapTagihanAcara, ringkasanAcara, ringkasanSemua } from './hitung'
import type { AcaraRab, PengeluaranRab } from './types'
import type { InputPengeluaranBaru, RabStore } from './useRab'
import './Rab.css'

const formatTanggalPanjang = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function tampilTanggal(nilai?: string): string | null {
  if (!nilai) return null
  const [y, m, d] = nilai.split('-').map(Number)
  if (!y || !m || !d) return nilai
  return formatTanggalPanjang.format(new Date(y, m - 1, d))
}

function inisial(nama: string): string {
  const huruf = nama.trim().replace(/^[^a-zA-Z0-9]+/, '')
  return (huruf[0] ?? nama[0] ?? '?').toUpperCase()
}

export function Rab({ store }: { store: RabStore }) {
  const {
    acara,
    tersimpan,
    tambahAcara,
    hapusAcara,
    tambahPengeluaran,
    hapusPengeluaran,
    tandaiLunas,
    lunasiPasangan,
  } = store
  const { akun } = usePengguna()
  const [terpilihId, setTerpilihId] = useState<string | null>(() => acara[0]?.id ?? null)
  const [menambahAcara, setMenambahAcara] = useState(false)
  const [menambahItem, setMenambahItem] = useState(false)
  const [tampilLogin, setTampilLogin] = useState(false)
  const [konfirmasiHapusAcara, setKonfirmasiHapusAcara] = useState(false)

  const totalSemua = useMemo(() => ringkasanSemua(acara), [acara])
  const acaraAktif = acara.find((a) => a.id === terpilihId) ?? acara[0] ?? null
  const semuaNama = useMemo(() => {
    const dasar = circle.members.map((m) => m.name)
    if (akun && !dasar.some((n) => adalahAkun(akun, n))) {
      return [...dasar, akun.nama]
    }
    return dasar
  }, [akun])

  const bukaAcaraBaru = () => {
    if (!akun) {
      setTampilLogin(true)
      return
    }
    setTampilLogin(false)
    setMenambahAcara(true)
  }

  const bukaTambahItem = () => {
    if (!akun) {
      setTampilLogin(true)
      return
    }
    setTampilLogin(false)
    setMenambahItem(true)
  }

  return (
    <div className="rab">
      <div className="rab-head">
        <p className="rab-lede">
          Catat pengeluaran main yang ditalangi dulu. Hanya pemilik talangan yang bisa menandai lunas atau menghapus
          catatannya.
        </p>
        <button
          type="button"
          className="button button-primary"
          onClick={bukaAcaraBaru}
          disabled={menambahAcara && Boolean(akun)}
        >
          Acara baru
        </button>
      </div>

      {!akun && tampilLogin && (
        <PanelAuth
          judul="Masuk untuk mengelola Dana Talang"
          deskripsi="Akun yang masuk otomatis menjadi pemilik talangan saat menambah pengeluaran."
          bisaBatal
          onSelesai={() => setTampilLogin(false)}
        />
      )}

      {!akun && !tampilLogin && (
        <p className="rab-lock-banner">
          Mode lihat saja.{' '}
          <button type="button" className="text-button" onClick={() => setTampilLogin(true)}>
            Masuk akun
          </button>{' '}
          untuk mencatat pengeluaran atau menandai lunas.
        </p>
      )}

      <dl className="rab-stats">
        <div>
          <dt>Total pengeluaran</dt>
          <dd>{rupiah(totalSemua.total)}</dd>
        </div>
        <div>
          <dt>Belum diganti</dt>
          <dd>
            {rupiah(totalSemua.sisaTagihan)}
            <span className="rab-stat-note" data-state={totalSemua.jumlahBelumBayar > 0 ? 'belum' : 'lunas'}>
              {totalSemua.jumlahBelumBayar > 0
                ? `${totalSemua.jumlahBelumBayar} tagihan belum lunas`
                : 'Semua sudah lunas'}
            </span>
          </dd>
        </div>
        <div>
          <dt>Jumlah acara</dt>
          <dd>
            {acara.length} acara
            <span className="rab-stat-note">
              {totalSemua.acaraAktif > 0
                ? `${totalSemua.acaraAktif} acara masih ada sisa`
                : 'Tidak ada tagihan menggantung'}
            </span>
          </dd>
        </div>
      </dl>

      {akun && menambahAcara && (
        <FormAcaraBaru
          onBatal={() => setMenambahAcara(false)}
          onSimpan={(input) => {
            const baru = tambahAcara({ ...input, dibuatOleh: akun.nama })
            setTerpilihId(baru.id)
            setMenambahAcara(false)
            setMenambahItem(true)
            setKonfirmasiHapusAcara(false)
          }}
        />
      )}

      {acara.length === 0 ? (
        <p className="rab-empty">
          Belum ada catatan acara. Klik <strong>Acara baru</strong> saat kalian mau patungan main, makan, atau jalan.
        </p>
      ) : (
        <>
          <div className="rab-tabs" role="tablist" aria-label="Pilih acara">
            {acara.map((ev) => {
              const info = ringkasanAcara(ev)
              const aktif = acaraAktif?.id === ev.id
              return (
                <button
                  key={ev.id}
                  type="button"
                  role="tab"
                  aria-selected={aktif}
                  className="rab-tab"
                  data-aktif={aktif}
                  onClick={() => {
                    setTerpilihId(ev.id)
                    setMenambahItem(false)
                    setKonfirmasiHapusAcara(false)
                  }}
                >
                  <span className="rab-tab-nama">{ev.nama}</span>
                  <span className="rab-tab-status" data-state={info.lunasSemua ? 'lunas' : 'belum'}>
                    {info.lunasSemua ? 'Lunas' : rupiah(info.sisaTagihan)}
                  </span>
                </button>
              )
            })}
          </div>

          {acaraAktif && (
            <PanelAcara
              acara={acaraAktif}
              akun={akun}
              semuaNama={semuaNama}
              menambahItem={menambahItem && Boolean(akun)}
              onMulaiTambahItem={bukaTambahItem}
              onBatalTambahItem={() => setMenambahItem(false)}
              onSimpanItem={(input) => {
                tambahPengeluaran(acaraAktif.id, input)
                setMenambahItem(false)
              }}
              onHapusItem={(itemId) => hapusPengeluaran(acaraAktif.id, itemId)}
              onTandaiLunas={(itemId, nama) => tandaiLunas(acaraAktif.id, itemId, nama)}
              onLunasiPasangan={(dari, ke) => lunasiPasangan(acaraAktif.id, dari, ke)}
              konfirmasiHapusAcara={konfirmasiHapusAcara}
              onMintaHapusAcara={() => setKonfirmasiHapusAcara(true)}
              onBatalHapusAcara={() => setKonfirmasiHapusAcara(false)}
              onHapusAcara={() => {
                hapusAcara(acaraAktif.id)
                setKonfirmasiHapusAcara(false)
                setMenambahItem(false)
              }}
            />
          )}
        </>
      )}

      {!tersimpan && (
        <p className="form-error">Perubahan belum tersimpan karena browser ini tidak mengizinkan penyimpanan.</p>
      )}
    </div>
  )
}

function PanelAcara({
  acara,
  akun,
  semuaNama,
  menambahItem,
  onMulaiTambahItem,
  onBatalTambahItem,
  onSimpanItem,
  onHapusItem,
  onTandaiLunas,
  onLunasiPasangan,
  konfirmasiHapusAcara,
  onMintaHapusAcara,
  onBatalHapusAcara,
  onHapusAcara,
}: {
  acara: AcaraRab
  akun: Akun | null
  semuaNama: string[]
  menambahItem: boolean
  onMulaiTambahItem: () => void
  onBatalTambahItem: () => void
  onSimpanItem: (input: InputPengeluaranBaru) => void
  onHapusItem: (itemId: string) => void
  onTandaiLunas: (itemId: string, nama: string) => void
  onLunasiPasangan: (dari: string, ke: string) => void
  konfirmasiHapusAcara: boolean
  onMintaHapusAcara: () => void
  onBatalHapusAcara: () => void
  onHapusAcara: () => void
}) {
  const info = ringkasanAcara(acara)
  const rekap = rekapTagihanAcara(acara)
  const tanggalTampil = tampilTanggal(acara.tanggal)
  const bisaHapusAcara =
    Boolean(akun) &&
    (adalahAdmin(akun) || Boolean(acara.contoh) || !acara.dibuatOleh || adalahAkun(akun, acara.dibuatOleh))

  return (
    <section className="rab-event" aria-label={acara.nama}>
      <div className="rab-event-head">
        <div className="rab-event-title-wrap">
          <p className="rab-eyebrow">Acara</p>
          <div className="rab-event-title-row">
            <h3 className="rab-event-title">{acara.nama}</h3>
            {acara.contoh && <span className="chip">Contoh</span>}
          </div>
          <p className="rab-event-meta">
            {tanggalTampil && <span>{tanggalTampil} · </span>}
            <span>Total {rupiah(info.total)}</span>
            <span> · {acara.pengeluaran.length} pengeluaran</span>
            {acara.dibuatOleh && <span> · dibuat {acara.dibuatOleh}</span>}
          </p>
        </div>

        <div className="rab-event-actions">
          <button
            type="button"
            className="button button-primary button-small"
            onClick={onMulaiTambahItem}
            disabled={menambahItem}
          >
            + Tambah pengeluaran
          </button>
          {bisaHapusAcara &&
            (konfirmasiHapusAcara ? (
              <div className="rab-confirm">
                <span>Hapus acara ini?</span>
                <button type="button" className="button button-danger button-small" onClick={onHapusAcara}>
                  Hapus
                </button>
                <button type="button" className="button button-quiet button-small" onClick={onBatalHapusAcara}>
                  Batal
                </button>
              </div>
            ) : (
              <button type="button" className="text-button" onClick={onMintaHapusAcara}>
                Hapus acara
              </button>
            ))}
        </div>
      </div>

      {akun && menambahItem && (
        <FormPengeluaran
          akun={akun}
          semuaNama={semuaNama}
          onBatal={onBatalTambahItem}
          onSimpan={onSimpanItem}
        />
      )}

      <div className="rab-columns">
        <aside className="rab-rekap" aria-label="Rekap ganti uang">
          <h4 className="rab-rekap-title">Rekap ganti uang</h4>
          {acara.pengeluaran.length === 0 ? (
            <p className="rab-rekap-wait">Belum ada pengeluaran untuk direkap.</p>
          ) : rekap.length === 0 ? (
            <p className="rab-rekap-lunas">Semua talangan di acara ini sudah lunas.</p>
          ) : (
            <ul className="rab-rekap-list">
              {rekap.map((baris) => {
                const bisaLunasi = bisaKelolaData(akun, baris.ke)
                return (
                  <li key={`${baris.dari}->${baris.ke}`} className="rab-rekap-row">
                    <div className="rab-rekap-text">
                      <span className="rab-rekap-pair">
                        <strong>{baris.dari}</strong>
                        <span className="rab-rekap-panah" aria-hidden="true">
                          →
                        </span>
                        <strong>{baris.ke}</strong>
                      </span>
                      <span className="rab-rekap-jml">{rupiah(baris.jumlah)}</span>
                    </div>
                    {bisaLunasi ? (
                      <button
                        type="button"
                        className="button button-quiet button-small"
                        onClick={() => onLunasiPasangan(baris.dari, baris.ke)}
                      >
                        Tandai lunas
                      </button>
                    ) : (
                      <span className="rab-rekap-wait">Konfirmasi oleh {baris.ke}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <div className="rab-items-col">
          <h4 className="rab-section-title">Pengeluaran ({acara.pengeluaran.length})</h4>
          {acara.pengeluaran.length === 0 ? (
            <p className="rab-empty">Belum ada pengeluaran di acara ini. Tambahkan yang pertama di atas.</p>
          ) : (
            <ul className="rab-list">
              {acara.pengeluaran.map((item) => (
                <BarisPengeluaran
                  key={item.id}
                  item={item}
                  bisaKelola={bisaKelolaData(akun, item.ditalangiOleh)}
                  onTandaiLunas={(nama) => onTandaiLunas(item.id, nama)}
                  onHapus={() => onHapusItem(item.id)}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

function BarisPengeluaran({
  item,
  bisaKelola,
  onTandaiLunas,
  onHapus,
}: {
  item: PengeluaranRab
  bisaKelola: boolean
  onTandaiLunas: (nama: string) => void
  onHapus: () => void
}) {
  const [konfirmasi, setKonfirmasi] = useState(false)
  const info = porsiItem(item)

  return (
    <li className="rab-row">
      <div className="rab-row-top">
        <div className="rab-row-title-wrap">
          <h4 className="rab-row-title">{item.judul}</h4>
          <p className="rab-row-meta">
            <span>Talangin {item.ditalangiOleh}</span>
            <span>·</span>
            <span>{item.peserta.length > 1 ? `${rupiah(info.perOrang)}/orang` : 'Pribadi'}</span>
            {info.lunasSemua && <span className="rab-row-lunas">· Lunas</span>}
          </p>
        </div>
        <p className="rab-row-price">{rupiah(item.nominal)}</p>
      </div>

      <ul className="rab-members" aria-label={`Peserta ${item.judul}`}>
        {item.peserta.map((nama) => {
          const isPenalang = nama === item.ditalangiOleh
          if (isPenalang) {
            return (
              <li key={nama}>
                <span className="rab-member rab-member-penalang">
                  {nama}
                  <span className="rab-member-note">talangin</span>
                </span>
              </li>
            )
          }
          const lunas = item.lunas.includes(nama)
          return (
            <li key={nama}>
              <button
                type="button"
                className="rab-member"
                data-status={lunas ? 'lunas' : 'belum'}
                aria-pressed={lunas}
                disabled={!bisaKelola}
                aria-label={`${nama}, ${lunas ? 'sudah ganti' : 'belum ganti'}`}
                onClick={() => onTandaiLunas(nama)}
              >
                {lunas && <CheckIcon />}
                {nama}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="rab-row-actions">
        {info.penagihan.length > 0 && (
          <p className="rab-progress">
            {info.sudahBayar}/{info.penagihan.length} sudah ganti
          </p>
        )}
        {bisaKelola ? (
          konfirmasi ? (
            <div className="rab-confirm">
              <span>Hapus {item.judul}?</span>
              <button type="button" className="button button-danger button-small" onClick={onHapus}>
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
          <p className="rab-lock-note">Dikelola {item.ditalangiOleh}</p>
        )}
      </div>
    </li>
  )
}

function FormAcaraBaru({
  onBatal,
  onSimpan,
}: {
  onBatal: () => void
  onSimpan: (input: { nama: string; tanggal?: string }) => void
}) {
  const id = useId()
  const [nama, setNama] = useState('')
  const [tanggal, setTanggal] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!nama.trim()) return
    onSimpan({ nama: nama.trim(), tanggal: tanggal || undefined })
  }

  return (
    <form className="rab-form" onSubmit={submit} aria-labelledby={`${id}-judul`}>
      <h3 id={`${id}-judul`} className="rab-form-title">
        Acara baru
      </h3>
      <div className="rab-form-grid">
        <label className="rab-field" htmlFor={`${id}-nama`}>
          <span>Nama acara</span>
          <input
            id={`${id}-nama`}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            maxLength={50}
            placeholder="Misal: Bukber Bekas"
            autoComplete="off"
          />
        </label>
        <label className="rab-field" htmlFor={`${id}-tgl`}>
          <span>Tanggal (opsional)</span>
          <input
            id={`${id}-tgl`}
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
          />
        </label>
      </div>
      <div className="actions">
        <button type="submit" className="button button-primary button-small" disabled={!nama.trim()}>
          Buat acara
        </button>
        <button type="button" className="button button-quiet button-small" onClick={onBatal}>
          Batal
        </button>
      </div>
    </form>
  )
}

function FormPengeluaran({
  akun,
  semuaNama,
  onBatal,
  onSimpan,
}: {
  akun: Akun
  semuaNama: string[]
  onBatal: () => void
  onSimpan: (input: InputPengeluaranBaru) => void
}) {
  const id = useId()
  const isAdmin = adalahAdmin(akun)
  const [penalangPilihan, setPenalangPilihan] = useState(akun.nama)
  const ditalangiOleh = isAdmin ? penalangPilihan : akun.nama
  const [judul, setJudul] = useState('')
  const [nominalStr, setNominalStr] = useState('')
  const [peserta, setPeserta] = useState<string[]>(semuaNama)

  const nominal = Number(nominalStr) || 0
  const ikut = semuaNama.filter((nama) => nama === ditalangiOleh || peserta.includes(nama))
  const perOrang = Math.floor(nominal / Math.max(1, ikut.length))
  const bisaSimpan = judul.trim().length > 0 && nominal > 0 && ikut.length > 0

  const togglePeserta = (nama: string) => {
    setPeserta((list) => (list.includes(nama) ? list.filter((n) => n !== nama) : [...list, nama]))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!bisaSimpan) return
    onSimpan({
      judul: judul.trim(),
      nominal,
      ditalangiOleh,
      peserta: ikut,
    })
  }

  return (
    <form className="rab-form" onSubmit={submit} aria-labelledby={`${id}-judul`}>
      <h4 id={`${id}-judul`} className="rab-form-title">
        Pengeluaran baru
      </h4>
      <div className="rab-form-grid">
        <label className="rab-field" htmlFor={`${id}-keperluan`}>
          <span>Keperluan</span>
          <input
            id={`${id}-keperluan`}
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            maxLength={50}
            placeholder="Misal: Makan malam, bensin"
            autoComplete="off"
          />
        </label>

        <label className="rab-field" htmlFor={`${id}-harga`}>
          <span>Total harga</span>
          <span className="rab-money">
            <span aria-hidden="true">Rp</span>
            <input
              id={`${id}-harga`}
              inputMode="numeric"
              value={nominal ? angka(nominal) : ''}
              onChange={(e) => setNominalStr(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="150.000"
              autoComplete="off"
            />
          </span>
        </label>

        <div className="rab-field">
          <span>Ditalangi oleh</span>
          {isAdmin ? (
            <select
              value={penalangPilihan}
              onChange={(e) => setPenalangPilihan(e.target.value)}
              aria-label="Ditalangi oleh"
            >
              {semuaNama.map((nama) => (
                <option key={nama} value={nama}>
                  {nama}
                </option>
              ))}
            </select>
          ) : (
            <div className="rab-owner-lock" aria-label={`Ditalangi oleh ${ditalangiOleh} (akun aktif)`}>
              <span className="rab-owner-avatar" aria-hidden="true">
                {inisial(ditalangiOleh)}
              </span>
              <strong className="rab-owner-name">{ditalangiOleh}</strong>
              <span className="rab-owner-tag">Akun kamu</span>
            </div>
          )}
        </div>
      </div>

      <fieldset className="rab-fieldset">
        <legend className="rab-field-label">Yang ikut patungan</legend>
        <ul className="rab-members">
          {semuaNama.map((nama) => {
            const isPenalang = nama === ditalangiOleh
            const dipilih = isPenalang || peserta.includes(nama)
            return (
              <li key={nama}>
                <button
                  type="button"
                  className="rab-member"
                  data-status={dipilih ? 'lunas' : 'belum'}
                  aria-pressed={dipilih}
                  disabled={isPenalang}
                  onClick={() => togglePeserta(nama)}
                >
                  {dipilih && <CheckIcon />}
                  {nama}
                  {isPenalang && <span className="rab-member-note">talangin</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </fieldset>

      <p className="rab-form-summary">
        {!bisaSimpan
          ? 'Isi keperluan dan total harga terlebih dahulu.'
          : ikut.length > 1
            ? `${rupiah(perOrang)} per orang, dibagi rata ${ikut.length} orang.`
            : 'Hanya penalang, jadi dicatat sebagai pengeluaran pribadi.'}
      </p>

      <div className="actions">
        <button type="submit" className="button button-primary button-small" disabled={!bisaSimpan}>
          Simpan pengeluaran
        </button>
        <button type="button" className="button button-quiet button-small" onClick={onBatal}>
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
