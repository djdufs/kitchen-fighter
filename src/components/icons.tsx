/** 앱 전용 인라인 SVG 아이콘 (이모지 폰트 의존 제거) */
type P = { className?: string; size?: number }

export function PlateIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
    </svg>
  )
}

export function GiftIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M4 11h16v9H4z" />
      <path d="M2 7h20v4H2z" />
      <path d="M12 7v13" />
      <path d="M12 7C10 7 8 6 8 4.5S10 2 12 7zM12 7c2 0 4-1 4-2.5S14 2 12 7z" />
    </svg>
  )
}

export function BookIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M4 4h7a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4z" />
      <path d="M20 4h-3a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h3z" />
    </svg>
  )
}

export function BowlIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M3 11h18a9 9 0 0 1-9 9 9 9 0 0 1-9-9z" />
      <path d="M7 7.5c1-1.5 3-2 5-1.5M13 5c2-1 4-.5 5 .5" />
    </svg>
  )
}

export function ScrollIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2z" />
      <path d="M9 8h7M9 12h7M9 16h4" />
    </svg>
  )
}

export function FlameIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" aria-hidden>
      <path d="M12 2c3 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2.5-5 .2 1.6 1 2.5 2 2.5 1.5 0 2-1.5 1.5-3.5C11 5 11 3.5 12 2z" />
    </svg>
  )
}

export function CardIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="5" width="12" height="16" rx="2" />
      <path d="M8 3h11a2 2 0 0 1 2 2v14" />
    </svg>
  )
}

export function CoinIcon({ className = '', size = 14 }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v9M9.5 10h5M9.5 14h5" strokeLinecap="round" />
    </svg>
  )
}
