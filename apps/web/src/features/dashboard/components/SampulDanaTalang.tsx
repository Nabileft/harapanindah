/**
 * Ilustrasi vektor 3D transaksi QR (ponsel hitam memindai mesin POS biru-putih) untuk banner Dana Talang.
 * Dibangun murni dari SVG + CSS 3D supaya tetap tajam HD di layar Retina MacBook maupun iPhone.
 */
const QR_POLA_POS: readonly string[] = [
  '1111111010110101111111',
  '1000001001101001000001',
  '1011101011011101011101',
  '1011101010010001011101',
  '1011101001101101011101',
  '1000001010101001000001',
  '1111111010101001111111',
  '0000000011010100000000',
  '1101101101101011011010',
  '0110010110011100100111',
  '1011101011100110111001',
  '0010011100110101001100',
  '1110100110101011101011',
  '0000000010110101001010',
  '1111111011011101101101',
  '1000001001100010110010',
  '1011101010111011011101',
  '1011101011001100101011',
  '1011101001010111010100',
  '1000001011101000111011',
  '1111111010110111010110',
]

const QR_POLA_MINI: readonly string[] = [
  '1111101011111',
  '1000101010001',
  '1010100010101',
  '1000101010001',
  '1111101011111',
  '0000001100000',
  '1011010110101',
  '0100111001010',
  '1111100110111',
  '1000101011001',
  '1010101100110',
  '1000100101011',
  '1111101110101',
]

function renderQrModules(pola: readonly string[], x0: number, y0: number, size: number) {
  const sel: { x: number; y: number }[] = []
  for (let r = 0; r < pola.length; r += 1) {
    const baris = pola[r]
    for (let c = 0; c < baris.length; c += 1) {
      if (baris[c] === '1') sel.push({ x: x0 + c * size, y: y0 + r * size })
    }
  }
  return sel
}

const POS_MODULES = renderQrModules(QR_POLA_POS, 54, 152, 6)
const MINI_MODULES = renderQrModules(QR_POLA_MINI, 61, 130, 7.5)

export function SampulDanaTalang() {
  return (
    <div className="banner-dt">
      <div className="banner-dt-glow" />
      <div className="banner-dt-stage">
        <div className="banner-dt-pair">
          <div className="banner-dt-beam" />

          {/* Ponsel hitam pemindai QR */}
          <svg className="banner-dt-phone" viewBox="0 0 220 420" fill="none">
            <defs>
              <linearGradient id="dt-phone-body" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3b3e47" />
                <stop offset="32%" stopColor="#18191f" />
                <stop offset="72%" stopColor="#0e0f13" />
                <stop offset="100%" stopColor="#2b2e36" />
              </linearGradient>
              <linearGradient id="dt-phone-screen" x1="0%" y1="0%" x2="20%" y2="100%">
                <stop offset="0%" stopColor="#171b24" />
                <stop offset="56%" stopColor="#0e1118" />
                <stop offset="100%" stopColor="#0a0d12" />
              </linearGradient>
              <linearGradient id="dt-glass-sheen" x1="0%" y1="0%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
                <stop offset="36%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="58%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="dt-scan-line" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                <stop offset="22%" stopColor="#38bdf8" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#e0f2fe" stopOpacity="1" />
                <stop offset="78%" stopColor="#38bdf8" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="dt-scan-wash" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
              </linearGradient>
              <clipPath id="dt-phone-screen-clip">
                <rect x="16" y="16" width="188" height="388" rx="30" />
              </clipPath>
            </defs>

            {/* Bodi titanium gelap */}
            <rect x="6" y="6" width="208" height="408" rx="38" fill="#090a0d" />
            <rect
              x="7"
              y="7"
              width="206"
              height="406"
              rx="37"
              fill="url(#dt-phone-body)"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.5"
            />
            {/* Tombol samping */}
            <rect x="2" y="102" width="4" height="34" rx="2" fill="#3a3d45" />
            <rect x="2" y="148" width="4" height="46" rx="2" fill="#3a3d45" />
            <rect x="214" y="124" width="4" height="58" rx="2" fill="#3a3d45" />

            {/* Layar */}
            <g clipPath="url(#dt-phone-screen-clip)">
              <rect x="16" y="16" width="188" height="388" fill="url(#dt-phone-screen)" />

              {/* Status & judul pemindai */}
              <rect x="82" y="29" width="56" height="16" rx="8" fill="#050608" />
              <circle cx="126" cy="37" r="3" fill="#1e293b" />
              <text
                x="110"
                y="74"
                textAnchor="middle"
                fill="#e2e8f0"
                fontFamily="-apple-system, 'SF Pro Display', 'Inter', sans-serif"
                fontSize="12.5"
                fontWeight="600"
                letterSpacing="0.06em"
              >
                SCAN QR
              </text>

              {/* Viewfinder */}
              <rect x="44" y="108" width="132" height="132" rx="18" fill="rgba(15,23,42,0.72)" />
              <rect x="55" y="124" width="110" height="108" rx="10" fill="#ffffff" />
              {MINI_MODULES.map((m) => (
                <rect
                  key={`${m.x}-${m.y}`}
                  x={m.x}
                  y={m.y}
                  width="6.8"
                  height="6.8"
                  rx="1"
                  fill="#0f172a"
                />
              ))}

              {/* Garis pindai cyan */}
              <rect x="44" y="168" width="132" height="38" fill="url(#dt-scan-wash)" />
              <rect x="40" y="166" width="140" height="3.2" rx="1.6" fill="url(#dt-scan-line)" />

              {/* Siku viewfinder */}
              <path
                d="M44 134v-14a12 12 0 0 1 12-12h14M150 108h14a12 12 0 0 1 12 12v14M176 214v14a12 12 0 0 1-12 12h-14M70 240H56a12 12 0 0 1-12-12v-14"
                stroke="#38bdf8"
                strokeWidth="4"
                strokeLinecap="round"
              />

              {/* Kartu bawah putih */}
              <rect x="26" y="274" width="168" height="114" rx="18" fill="#f8fafc" />
              <rect x="42" y="294" width="76" height="9" rx="4.5" fill="#0f172a" fillOpacity="0.82" />
              <rect x="42" y="311" width="112" height="7" rx="3.5" fill="#94a3b8" fillOpacity="0.6" />
              <rect x="136" y="291" width="42" height="16" rx="8" fill="#10b981" fillOpacity="0.18" />
              <circle cx="147" cy="299" r="3.5" fill="#10b981" />
              <rect x="155" y="296.5" width="15" height="5" rx="2.5" fill="#059669" />

              {/* Pilihan pembayaran */}
              <circle cx="54" cy="348" r="11" fill="#0ea5e9" />
              <circle cx="84" cy="348" r="11" fill="#f59e0b" />
              <circle cx="114" cy="348" r="11" fill="#10b981" />
              <circle cx="144" cy="348" r="11" fill="#6366f1" />
              <rect x="42" y="368" width="136" height="8" rx="4" fill="#e2e8f0" />

              {/* Kilau kaca diagonal */}
              <polygon points="16,16 146,16 16,256" fill="url(#dt-glass-sheen)" />
            </g>
          </svg>

          {/* Mesin POS biru-putih */}
          <svg className="banner-dt-pos" viewBox="0 0 240 410" fill="none">
            <defs>
              <linearGradient id="dt-pos-body" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3ad0ff" />
                <stop offset="46%" stopColor="#0ea5e9" />
                <stop offset="100%" stopColor="#0265b8" />
              </linearGradient>
              <linearGradient id="dt-pos-depth" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#035da8" />
                <stop offset="100%" stopColor="#023d73" />
              </linearGradient>
              <linearGradient id="dt-pos-screen" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#f1f5f9" />
              </linearGradient>
              <linearGradient id="dt-pos-sheen" x1="0%" y1="0%" x2="100%" y2="75%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
                <stop offset="42%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="62%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Sisi kedalaman 3D bawah & kanan */}
            <rect x="22" y="34" width="204" height="366" rx="34" fill="url(#dt-pos-depth)" />
            {/* Bodi utama cyan-biru */}
            <rect
              x="14"
              y="14"
              width="206"
              height="368"
              rx="34"
              fill="url(#dt-pos-body)"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.6"
            />
            {/* Garis highlight atas */}
            <path
              d="M48 22h138"
              stroke="rgba(255,255,255,0.62)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Layar putih */}
            <rect
              x="29"
              y="32"
              width="176"
              height="282"
              rx="22"
              fill="url(#dt-pos-screen)"
              stroke="rgba(2,101,184,0.2)"
              strokeWidth="1.4"
            />

            {/* Pill header QRIS · BAYAR */}
            <rect x="52" y="50" width="130" height="24" rx="12" fill="#e0f2fe" />
            <circle cx="67" cy="62" r="4.2" fill="#10b981" />
            <text
              x="124"
              y="66.2"
              textAnchor="middle"
              fill="#0369a1"
              fontFamily="-apple-system, 'SF Pro Display', 'Inter', sans-serif"
              fontSize="11.5"
              fontWeight="700"
              letterSpacing="0.07em"
            >
              QRIS · BAYAR
            </text>

            {/* Nominal */}
            <text
              x="117"
              y="108"
              textAnchor="middle"
              fill="#0f172a"
              fontFamily="-apple-system, 'SF Pro Display', 'Inter', sans-serif"
              fontSize="26"
              fontWeight="700"
              letterSpacing="-0.03em"
            >
              Rp 150.000
            </text>
            <text
              x="117"
              y="128"
              textAnchor="middle"
              fill="#64748b"
              fontFamily="-apple-system, 'SF Pro Display', 'Inter', sans-serif"
              fontSize="10.5"
              fontWeight="500"
              letterSpacing="0.02em"
            >
              DANA TALANG · SIAP SCAN
            </text>

            {/* Bingkai QR vektor tajam */}
            <rect
              x="46"
              y="144"
              width="142"
              height="142"
              rx="12"
              fill="#ffffff"
              stroke="#e2e8f0"
              strokeWidth="1.5"
            />
            {POS_MODULES.map((m) => (
              <rect
                key={`${m.x}-${m.y}`}
                x={m.x}
                y={m.y}
                width="5.5"
                height="5.5"
                rx="0.9"
                fill="#0b1220"
              />
            ))}

            {/* Garis kecil dekorasi footer layar */}
            <rect x="68" y="297" width="98" height="4.5" rx="2.25" fill="#cbd5e1" />

            {/* Slot kartu bawah */}
            <rect x="48" y="340" width="138" height="14" rx="7" fill="#033b6d" />
            <rect x="54" y="345" width="126" height="4" rx="2" fill="#021f3b" />
            <circle cx="192" cy="347" r="4" fill="#a7f3d0" />

            {/* Kilau lembut pada layar */}
            <path
              d="M29 54a22 22 0 0 1 22-22h110L29 224V54z"
              fill="url(#dt-pos-sheen)"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}
