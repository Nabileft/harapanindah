/**
 * Ilustrasi vektor 3D folder "Social Media" bergaya iOS dark glass untuk banner Thread.
 * Dibangun murni dari SVG + CSS 3D supaya tetap tajam di layar Retina MacBook maupun iPhone.
 */
const TIKTOK_NOTE =
  'M71.5 23c1.8 11.4 8.7 19.3 20 20.4v12.8c-7.4.3-13.9-1.9-19.8-5.7v25.7c0 16.5-12.1 27.3-27.7 27.3-14.9 0-26.6-11.2-26.6-26.1 0-15.4 12.1-26.7 27.8-26.7 2.1 0 4.2.2 6.2.7v13.7c-1.8-.6-3.7-1-5.8-1-7.8 0-14 5.7-14 13.4 0 7.6 5.9 13.2 13.7 13.2 8.2 0 13.5-5.6 13.5-15.4V23h12.7z'

export function SampulThread() {
  return (
    <div className="banner-th">
      <div className="banner-th-glow" />
      <div className="banner-th-stage">
        <div className="banner-th-tilt">
          <span className="banner-th-heading">Social Media</span>
          <div className="banner-th-folder">
            <div className="banner-th-grid">
              <div className="banner-th-app">
                <svg className="banner-th-icon" viewBox="0 0 120 120" fill="none">
                  <rect width="120" height="120" rx="27" fill="#050507" />
                  <path d={TIKTOK_NOTE} transform="translate(-3 -2.2)" fill="#25f4ee" />
                  <path d={TIKTOK_NOTE} transform="translate(3.2 2.4)" fill="#fe2c55" />
                  <path d={TIKTOK_NOTE} fill="#ffffff" />
                </svg>
                <span className="banner-th-label">TikTok</span>
              </div>

              <div className="banner-th-app">
                <svg className="banner-th-icon" viewBox="0 0 120 120" fill="none">
                  <defs>
                    <radialGradient id="th-ig-warm" cx="28%" cy="105%" r="128%">
                      <stop offset="0%" stopColor="#ffd859" />
                      <stop offset="28%" stopColor="#ff6b35" />
                      <stop offset="56%" stopColor="#d62976" />
                      <stop offset="82%" stopColor="#6c3ce9" />
                      <stop offset="100%" stopColor="#4f5bd5" />
                    </radialGradient>
                    <radialGradient id="th-ig-cool" cx="14%" cy="12%" r="72%">
                      <stop offset="0%" stopColor="#4f5bd5" stopOpacity="0.88" />
                      <stop offset="55%" stopColor="#833ab4" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#833ab4" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <rect width="120" height="120" rx="27" fill="url(#th-ig-warm)" />
                  <rect width="120" height="120" rx="27" fill="url(#th-ig-cool)" />
                  <rect
                    x="24.5"
                    y="24.5"
                    width="71"
                    height="71"
                    rx="20"
                    stroke="#ffffff"
                    strokeWidth="7.2"
                  />
                  <circle cx="60" cy="60" r="16.5" stroke="#ffffff" strokeWidth="7.2" />
                  <circle cx="80.5" cy="39.5" r="4.6" fill="#ffffff" />
                </svg>
                <span className="banner-th-label">Instagram</span>
              </div>

              <div className="banner-th-app">
                <svg className="banner-th-icon" viewBox="0 0 120 120" fill="none">
                  <defs>
                    <linearGradient id="th-fb-bg" x1="50%" y1="0%" x2="50%" y2="100%">
                      <stop offset="0%" stopColor="#2d8cff" />
                      <stop offset="52%" stopColor="#1877f2" />
                      <stop offset="100%" stopColor="#1358d6" />
                    </linearGradient>
                    <clipPath id="th-fb-clip">
                      <rect width="120" height="120" rx="27" />
                    </clipPath>
                  </defs>
                  <rect width="120" height="120" rx="27" fill="url(#th-fb-bg)" />
                  <g clipPath="url(#th-fb-clip)">
                    <path
                      d="M78.2 76.2L81.4 56H62.8V42.9c0-5.5 2.7-10.9 11.4-10.9H83V14.8s-8-1.4-15.6-1.4c-15.9 0-26.3 9.7-26.3 27.1V56H23.4v20.2h17.7V124h21.7V76.2h15.4z"
                      fill="#ffffff"
                      transform="translate(8 6)"
                    />
                  </g>
                </svg>
                <span className="banner-th-label">Facebook</span>
              </div>

              <div className="banner-th-app">
                <svg className="banner-th-icon" viewBox="0 0 120 120" fill="none">
                  <rect
                    x="1"
                    y="1"
                    width="118"
                    height="118"
                    rx="26"
                    fill="#050507"
                    stroke="rgba(255,255,255,0.34)"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M71.9 54.7L95.6 27h-5.6L69.4 51.1 52.9 27H33.9l24.9 36.2L33.9 92h5.6l21.8-25.4L78.7 92h19L71.9 54.7zm-7.7 9l-2.5-3.6L41.6 31.2h8.6l16.1 23 2.5 3.6 20.9 29.9h-8.6L64.2 63.7z"
                    fill="#ffffff"
                    transform="translate(-5 0)"
                  />
                </svg>
                <span className="banner-th-label">X</span>
              </div>

              <div className="banner-th-app">
                <svg className="banner-th-icon" viewBox="0 0 120 120" fill="none">
                  <rect width="120" height="120" rx="27" fill="#fffc00" />
                  <path
                    d="M60 22c-13.2 0-21.8 9.2-21.8 22.8v9.4c-2 .9-4.1.6-6.2-.4-1.4-.6-2.9-.5-3.9.5-1.1 1.1-1 3.1.4 4.3 2.1 1.8 5.2 2.9 7.8 3.6.7.2 1.1.9.8 1.6-2.3 5.5-8 12.1-14.6 15.2-1.8.8-2.3 2.9-1.2 4.3 1.4 1.8 5.4 2.9 9.5 3.7.8.2 1.4.8 1.6 1.6.4 1.4.8 2.9 2.2 3.3 2 .6 4.9-.5 8.6.2 4.1.7 7.6 5.9 16.8 5.9s12.7-5.2 16.8-5.9c3.7-.7 6.6.4 8.6-.2 1.4-.4 1.8-1.9 2.2-3.3.2-.8.8-1.4 1.6-1.6 4.1-.8 8.1-1.9 9.5-3.7 1.1-1.4.6-3.5-1.2-4.3-6.6-3.1-12.3-9.7-14.6-15.2-.3-.7.1-1.4.8-1.6 2.6-.7 5.7-1.8 7.8-3.6 1.4-1.2 1.5-3.2.4-4.3-1-1-2.5-1.1-3.9-.5-2.1 1-4.2 1.3-6.2.4v-9.4C81.8 31.2 73.2 22 60 22z"
                    fill="#ffffff"
                    stroke="#09090b"
                    strokeWidth="5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="banner-th-label">Snapchat</span>
              </div>

              <div className="banner-th-app">
                <svg className="banner-th-icon" viewBox="0 0 120 120" fill="none">
                  <rect width="120" height="120" rx="27" fill="#f4f5f7" />
                  <path
                    d="M99.8 41.2c-.9-3.6-3.8-6.4-7.4-7.4C85.8 32 60 32 60 32s-25.8 0-32.4 1.8c-3.6 1-6.5 3.8-7.4 7.4C18.4 47.8 18.4 60 18.4 60s0 12.2 1.8 18.8c.9 3.6 3.8 6.4 7.4 7.4C34.2 88 60 88 60 88s25.8 0 32.4-1.8c3.6-1 6.5-3.8 7.4-7.4 1.8-6.6 1.8-18.8 1.8-18.8s0-12.2-1.8-18.8z"
                    fill="#ff0028"
                  />
                  <path d="M51.5 72.1L72.8 60 51.5 47.9v24.2z" fill="#ffffff" />
                </svg>
                <span className="banner-th-label">YouTube</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
