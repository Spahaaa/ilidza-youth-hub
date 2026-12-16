import type { CSSProperties } from 'react'

// A folded paper boat: somebody's request on its way. The volunteer's boat is amber.
interface PaperBoatProps {
  amber?: boolean
  className?: string
  style?: CSSProperties
}

export function PaperBoat({ amber = false, className = '', style }: PaperBoatProps) {
  const light = amber ? '#f2a93b' : '#ffffff'
  const shade = amber ? '#d98c1c' : '#dfe6e4'
  return (
    <svg aria-hidden viewBox="0 0 120 92" className={className} style={style}>
      <path d="M14 76q46 14 92 0l-7 8q-39 9-78 0Z" fill="#0a4f47" opacity=".35" />
      <g stroke="#13233a" strokeWidth="3" strokeLinejoin="round">
        <path d="M60 6 88 50H32Z" fill={light} />
        <path d="M60 6v44h28Z" fill={shade} />
        <path d="M4 42 32 50h56l28-8-20 36H24Z" fill={light} />
        <path d="M60 50h28l28-8-20 36H60Z" fill={shade} />
        <path d="M60 50 24 78M60 50l36 28" fill="none" strokeWidth="1.5" opacity=".5" />
      </g>
    </svg>
  )
}
