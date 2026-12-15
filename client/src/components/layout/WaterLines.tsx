// The visual motif of the site: currents of spring water, drawn as thin flowing lines.
const WIDTH = 800
const HEIGHT = 600
const LINES = 22

// Each line is a slow wave. Lines lower down are calmer and further apart, like a river opening up.
function currentPath(index: number): string {
  const depth = index / (LINES - 1)
  const baseline = 30 + depth * (HEIGHT + 60)
  const points: string[] = []
  for (let x = -40; x <= WIDTH + 40; x += 20) {
    const bend = Math.sin(x / 150 + index * 0.16) * (46 - depth * 26)
    const ripple = Math.sin(x / 58 - index * 0.42) * (9 - depth * 5)
    points.push(`${x} ${(baseline + bend + ripple - x * 0.12).toFixed(1)}`)
  }
  return `M${points.join('L')}`
}

const paths = Array.from({ length: LINES }, (_, index) => currentPath(index))

// Fills its parent (which must be "relative"). The color comes from the text color.
export function WaterLines({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none absolute inset-0 size-full ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
    >
      {paths.map((d, index) => (
        <path key={d} d={d} strokeWidth={index % 4 === 0 ? 2.5 : 1.25} opacity={index % 4 === 0 ? 0.5 : 0.28} />
      ))}
    </svg>
  )
}
