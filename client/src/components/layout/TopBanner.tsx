import { useI18n } from '@/i18n'
import { DEMO_MODE } from '@/lib/constants'

const INK = '#0b3136'

// A leafy branch that hangs into the picture, like on the long alley to the spring of the Bosna
const LEAVES = [
  [18, 10, -20], [44, 16, 18], [70, 11, -12], [96, 21, 26], [122, 17, -8], [150, 29, 20], [176, 25, -16], [204, 38, 14],
  [30, 25, 34], [60, 30, -28], [88, 36, 12], [116, 41, -22], [140, 46, 30], [12, 41, 8], [48, 47, -14], [76, 53, 22],
]

function Branch() {
  return (
    <g fill={INK}>
      <path d="M-10-4C60 4 130 14 222 42" fill="none" stroke={INK} strokeWidth="3.5" />
      <path d="M20 4C40 22 60 36 92 54M96 12c12 14 26 24 50 36" fill="none" stroke={INK} strokeWidth="2.2" />
      {LEAVES.map(([x, y, turn]) => (
        <path key={`${x} ${y}`} d="M0 0C7-11 20-11 27 0 20 9 7 9 0 0Z" transform={`translate(${x} ${y}) rotate(${turn})`} />
      ))}
    </g>
  )
}

// The slim picture at the very top: morning over the mountains, seen through the trees.
// It isn't fixed, so it simply disappears when somebody scrolls down.
export function TopBanner() {
  const { t } = useI18n()
  return (
    <div role="region" aria-label={t('nav.notice')} className="relative h-12 overflow-hidden sm:h-15">
      <svg aria-hidden viewBox="0 0 1600 60" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id="morning" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#3f9d95" />
            <stop offset=".3" stopColor="#9fd6bd" />
            <stop offset=".5" stopColor="#ffdcae" />
            <stop offset=".7" stopColor="#9fd6bd" />
            <stop offset="1" stopColor="#3f9d95" />
          </linearGradient>
        </defs>
        <rect width="1600" height="60" fill="url(#morning)" />
        <circle cx="800" cy="56" r="66" fill="#ffe9c9" opacity=".55" />
        <path d="M0 60V44l120-16 90 12 130-24 110 22 120-14 130 18 120-10 130 12 110-20 130 18 120-22 110 18 140-14 160 18V60Z" fill="#5fb3a6" opacity=".55" />
        <path d="M0 60V52l170-12 140 12 180-10 150 12 170-6 190 8 180-12 160 10 140-10 120 8V60Z" fill="#2f857e" opacity=".5" />
        <Branch />
        <g transform="translate(1600 0) scale(-1 1)">
          <Branch />
        </g>
        {/* A heron on its way to the spring */}
        <path d="M1118 24c8-9 18-12 30-10-8 3-13 7-16 12 9-1 17 1 24 6-11-1-20 1-28 5-5 3-12 3-18 1l-16 3 13-7c3-4 7-8 11-10Z" fill={INK} />
      </svg>
      <p
        className={`relative grid h-full place-items-center px-14 text-center font-heading leading-tight font-bold text-balance text-[#0b3136] sm:px-56 ${
          DEMO_MODE ? 'text-[0.7rem] sm:text-sm sm:tracking-wide' : 'text-xs tracking-[0.18em] uppercase sm:text-sm'
        }`}
      >
        {t(DEMO_MODE ? 'common.demoBanner' : 'common.motto')}
      </p>
    </div>
  )
}
