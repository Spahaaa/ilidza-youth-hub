// Flat, poster-like drawings of Ilidža: the tree avenue, the stone bridge and a river gauge.

const INK = '#13233a'

// Trees of the avenue that leads to the spring. Heights and colors repeat in an uneven rhythm.
const TREES = [
  { x: 40, height: 150, width: 62, color: '#0e7c6b' },
  { x: 108, height: 196, width: 74, color: '#0a4f47' },
  { x: 178, height: 128, width: 58, color: '#f2a93b' },
  { x: 246, height: 176, width: 70, color: '#0e7c6b' },
  { x: 322, height: 214, width: 80, color: '#12a08a' },
  { x: 396, height: 140, width: 60, color: '#0a4f47' },
  { x: 462, height: 184, width: 72, color: '#f2a93b' },
  { x: 536, height: 156, width: 64, color: '#0e7c6b' },
]

export function TreeAvenue({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 580 230" className={className}>
      {TREES.map(({ x, height, width, color }) => {
        const top = 224 - height
        const crown = height * 0.72
        return (
          <g key={x}>
            <path d={`M${x} 226V${top + 24}`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <rect x={x - width / 2} y={top} width={width} height={crown} rx={width / 2} fill={color} />
            <path
              d={`M${x} ${top + crown}V${top + crown * 0.35}M${x} ${top + crown * 0.72}l${width * 0.24} ${-width * 0.26}M${x} ${top + crown * 0.56}l${-width * 0.22} ${-width * 0.24}`}
              stroke={INK}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )
      })}
      <path d="M0 227h580" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

const ARCHES = [90, 250, 420, 600, 780, 950, 1110]

// Stone bridge across the whole page. The river passes behind its arches.
export function StoneBridge({ className = '' }: { className?: string }) {
  const openings = ARCHES.map((x, index) => {
    const half = 52 + (3 - Math.abs(index - 3)) * 8
    const top = 190 - half * 1.15
    return `M${x - half} 262V${top + half}A${half} ${half} 0 0 1 ${x + half} ${top + half}V262Z`
  }).join('')
  return (
    <svg aria-hidden viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" className={className}>
      <path
        d={`M-10 88Q600 -34 1210 88V262H-10Z${openings}`}
        fill="#e9dfc8"
        stroke={INK}
        strokeWidth="4"
        fillRule="evenodd"
      />
      <path d="M-10 108Q600 -14 1210 108" fill="none" stroke={INK} strokeWidth="3" />
      <g stroke={INK} strokeWidth="2.5" opacity=".35" strokeLinecap="round">
        <path d="M22 130h34M170 112h30M318 92h44M486 70h40M676 72h38M848 88h42M1010 110h36M1150 130h30M168 168h20M334 150h24M508 140h22M690 140h24M864 152h22M1026 170h18" />
      </g>
    </svg>
  )
}

// A river gauge: the painted staff on a bank that shows how high the water stands.
export function RiverGauge({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 150 420" className={className}>
      <rect x="32" y="4" width="62" height="412" rx="4" fill="#ffffff" stroke={INK} strokeWidth="4" />
      {Array.from({ length: 10 }, (_, index) => {
        const y = 18 + index * 40
        const left = index % 2 === 0
        return (
          <g key={y} fill={index < 5 ? '#c2410c' : INK}>
            <rect x={left ? 34 : 63} y={y} width="29" height="8" />
            <rect x={left ? 34 : 63} y={y + 16} width="29" height="8" />
            <rect x={left ? 34 : 63} y={y} width="8" height="24" />
            <text x="106" y={y + 10} fontSize="20" fontWeight="700" fill={INK} className="font-heading">
              {index % 2 === 0 ? 10 - index : ''}
            </text>
          </g>
        )
      })}
      <path d="M0 300q18-12 37 0t38 0 37 0 38 0v120H0Z" fill="#0e7c6b" opacity=".88" />
      <path d="M0 326q18-12 37 0t38 0 37 0 38 0M0 356q18-12 37 0t38 0 37 0 38 0" fill="none" stroke="#bfeee2" strokeWidth="2.5" opacity=".7" />
    </svg>
  )
}
