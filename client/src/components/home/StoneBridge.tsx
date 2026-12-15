const INK = '#13233a'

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
