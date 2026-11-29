/** 치즈태비 고양이 셰프 + 셰프 모자 마스코트 (SVG) */

export function ChefHat({ className = '', size = 40 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <defs>
        <linearGradient id="hatg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf5" />
          <stop offset="100%" stopColor="#f2dfb4" />
        </linearGradient>
      </defs>
      <path
        d="M17 47c-6.6 0-12-4.6-12-10.4 0-5.2 3.8-9.4 8.9-10.2C14.8 18.6 20 13.5 26.6 13.5c3.8 0 7.2 1.8 9.4 4.6 1.9-1.9 4.5-3 7.3-3 5.9 0 10.7 4.6 10.7 10.3 0 .6 0 1.2-.1 1.7 3.9.9 6.6 4.2 6.6 8 0 4.4-3.9 7.9-8.7 7.9H17z"
        fill="url(#hatg)"
        stroke="#3c1f0d"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="17" y="45" width="33" height="11" rx="4" fill="#f6e6c1" stroke="#3c1f0d" strokeWidth="3" />
      <path d="M23 50.5h21" stroke="#e0c894" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function CatChef({
  className = '',
  size = 180,
  mood = 'smile',
}: {
  className?: string
  size?: number
  mood?: 'smile' | 'wink' | 'angry'
}) {
  return (
    <svg viewBox="0 0 200 214" width={size} height={(size * 214) / 200} className={className} aria-hidden>
      <defs>
        <linearGradient id="furG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8bf67" />
          <stop offset="100%" stopColor="#e58f2a" />
        </linearGradient>
        <linearGradient id="noseG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff9aa2" />
          <stop offset="100%" stopColor="#e2687a" />
        </linearGradient>
        <linearGradient id="coatG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="100%" stopColor="#efe3cd" />
        </linearGradient>
      </defs>

      {/* 몸통 */}
      <path
        d="M38 214c0-32 27-52 62-52s62 20 62 52z"
        fill="url(#coatG)"
        stroke="#3c1f0d"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* 스카프 */}
      <path d="M80 166l20 18 20-18-8-6H88z" fill="#b81d24" stroke="#3c1f0d" strokeWidth="4" strokeLinejoin="round" />
      <path d="M100 182l-8 26 8 6 8-6z" fill="#b81d24" stroke="#3c1f0d" strokeWidth="4" strokeLinejoin="round" />
      {/* 단추 */}
      <circle cx="78" cy="196" r="3.6" fill="#3c1f0d" />
      <circle cx="122" cy="196" r="3.6" fill="#3c1f0d" />

      {/* 귀 */}
      <path d="M48 74L42 26l48 22z" fill="url(#furG)" stroke="#3c1f0d" strokeWidth="5" strokeLinejoin="round" />
      <path d="M152 74l6-48-48 22z" fill="url(#furG)" stroke="#3c1f0d" strokeWidth="5" strokeLinejoin="round" />
      <path d="M55 64l-3-20 21 11z" fill="#f7a9b4" />
      <path d="M145 64l3-20-21 11z" fill="#f7a9b4" />

      {/* 얼굴 */}
      <ellipse cx="100" cy="112" rx="59" ry="53" fill="url(#furG)" stroke="#3c1f0d" strokeWidth="5" />

      {/* 이마 줄무늬 */}
      <path d="M86 66v12M100 62v16M114 66v12" stroke="#c96a15" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
      <path d="M47 100l13 3M45 112l12 4" stroke="#c96a15" strokeWidth="5.5" strokeLinecap="round" opacity="0.6" />
      <path d="M153 100l-13 3M155 112l-12 4" stroke="#c96a15" strokeWidth="5.5" strokeLinecap="round" opacity="0.6" />

      {/* 볼 */}
      <ellipse cx="100" cy="128" rx="38" ry="27" fill="#fff6e2" opacity="0.95" />
      <ellipse cx="63" cy="124" rx="9" ry="6" fill="#f7a9b4" opacity="0.5" />
      <ellipse cx="137" cy="124" rx="9" ry="6" fill="#f7a9b4" opacity="0.5" />

      {/* 눈 */}
      {mood === 'wink' ? (
        <>
          <path d="M68 112q11-12 22 0" stroke="#3c1f0d" strokeWidth="6" fill="none" strokeLinecap="round" />
          <ellipse cx="128" cy="112" rx="9.5" ry="12" fill="#3c1f0d" />
          <circle cx="131" cy="107" r="3.4" fill="#fff" />
        </>
      ) : mood === 'angry' ? (
        <>
          <path d="M62 100l20 9M138 100l-20 9" stroke="#3c1f0d" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="76" cy="116" rx="8" ry="9" fill="#3c1f0d" />
          <ellipse cx="124" cy="116" rx="8" ry="9" fill="#3c1f0d" />
        </>
      ) : (
        <>
          <ellipse cx="78" cy="111" rx="9.5" ry="12.5" fill="#3c1f0d" />
          <ellipse cx="122" cy="111" rx="9.5" ry="12.5" fill="#3c1f0d" />
          <circle cx="81" cy="106" r="3.4" fill="#fff" />
          <circle cx="125" cy="106" r="3.4" fill="#fff" />
        </>
      )}

      {/* 코/입 */}
      <path d="M94 122h12l-6 8z" fill="url(#noseG)" stroke="#3c1f0d" strokeWidth="2.6" strokeLinejoin="round" />
      <path
        d="M100 130c0 6-6 9-11 7M100 130c0 6 6 9 11 7"
        stroke="#3c1f0d"
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
      />

      {/* 수염 */}
      <path
        d="M58 124l-20-6M58 132l-22 2M142 124l20-6M142 132l22 2"
        stroke="#3c1f0d"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* 셰프 모자 */}
      <path
        d="M55 62c-11 0-19-8.4-19-18.6 0-9.4 7-17.2 16.4-18.4C56.2 13.4 68 6 81.6 6c6.6 0 12.6 2.8 16.8 7.4 3.2-2.4 7.2-3.8 11.4-3.8 9.6 0 17.6 7.6 17.6 17.2 0 .8-.1 1.6-.2 2.4 6.4 1.4 11 6.8 11 13.2 0 6.8-5.4 11.6-12.2 11.6z"
        fill="#fffdf7"
        stroke="#3c1f0d"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <rect x="60" y="56" width="80" height="16" rx="6" fill="#f6e6c1" stroke="#3c1f0d" strokeWidth="4" />
    </svg>
  )
}

export function VeggieBand({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 24" className={className} preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke="#b98a4a" strokeWidth="2" strokeLinecap="round" opacity="0.75">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((i) => (
          <g key={i} transform={`translate(${14 + i * 28}, 12)`}>
            {i % 3 === 0 && (
              <>
                <circle r="6" />
                <path d="M-3 -3l2 2M3 -3l-2 2" />
              </>
            )}
            {i % 3 === 1 && (
              <>
                <path d="M0 -8c3 4 3 10 0 15c-3-5-3-11 0-15z" />
                <path d="M0 -8c-3-1-5-4-5-6c3 1 4 3 5 6" />
              </>
            )}
            {i % 3 === 2 && (
              <>
                <path d="M-6 4c0-6 3-10 6-10s6 4 6 10z" />
                <path d="M0 -6v-5" />
              </>
            )}
          </g>
        ))}
      </g>
    </svg>
  )
}
