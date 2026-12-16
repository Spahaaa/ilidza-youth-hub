// Pure geometry for the river on the home page: from a few points to curves on the screen.

export interface Point {
  x: number
  y: number
}

// One sample along the middle of the river
export interface Sample extends Point {
  nx: number // direction across the river (unit length)
  ny: number
  half: number // half of the river's width here
  travelled: number // distance from the spring
}

export interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

// Everything that the drawings on the home page need to know, measured from the layout
export interface RiverShape {
  width: number
  height: number
  spring: { x: number; y: number; radius: number }
  samples: Sample[]
  meetingY: number // from here on, the volunteer's boat sails along
  crowdY: number // from here on, all the others join
  lakeY: number // where the river reaches the lake
  goal: Box & { x: number; y: number } // the text on the lake. The boats gather around it
  keepClear: Box[] // texts and buttons, where no decoration may be
}

const STEPS_PER_BEND = 60

// Smooth S-bends through all points. The river always flows straight down at each point,
// so y only ever grows, which makes it easy to find the boat's place on the screen.
export function sampleRiver(points: Point[], width: number, springRadius: number): Sample[] {
  const middle: Point[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const reach = (b.y - a.y) * 0.5
    for (let step = i === 0 ? 0 : 1; step <= STEPS_PER_BEND; step++) {
      const t = step / STEPS_PER_BEND
      const u = 1 - t
      middle.push({
        x: a.x * (u * u * u + 3 * u * u * t) + b.x * (3 * u * t * t + t * t * t),
        y: a.y * u * u * u + 3 * u * u * t * (a.y + reach) + 3 * u * t * t * (b.y - reach) + b.y * t * t * t,
      })
    }
  }

  soften(middle)

  let travelled = 0
  return middle.map((point, i) => {
    const before = middle[Math.max(0, i - 1)]
    const after = middle[Math.min(middle.length - 1, i + 1)]
    const dx = after.x - before.x
    const dy = after.y - before.y
    const length = Math.hypot(dx, dy) || 1
    if (i > 0) travelled += Math.hypot(point.x - before.x, point.y - before.y)
    // The river leaves the spring as a thread and opens up on its way down.
    const opening = Math.min(1, travelled / (width * 2.6))
    const eased = opening * opening * (3 - 2 * opening)
    return {
      ...point,
      nx: -dy / length,
      ny: dx / length,
      half: springRadius + (width / 2 - springRadius) * eased,
      travelled,
    }
  })
}

// Evens out the bends, so the inner bank has no sharp corners. The spring stays in its place.
function soften(points: Point[]) {
  for (let round = 0; round < 160; round++) {
    let previous = points[0].x
    for (let i = 1; i < points.length - 1; i++) {
      const current = points[i].x
      points[i].x = (previous + 2 * current + points[i + 1].x) / 4
      previous = current
    }
  }
}

const toPath = (points: Point[]) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`

// The water surface
export function riverShape(samples: Sample[]): string {
  const left = samples.map((s) => ({ x: s.x + s.nx * s.half, y: s.y + s.ny * s.half }))
  const right = samples.map((s) => ({ x: s.x - s.nx * s.half, y: s.y - s.ny * s.half }))
  return `${toPath([...left, ...right.reverse()])}Z`
}

// A thin line that follows the river. offset: -1 is one bank, 0 the middle, 1 the other bank.
export function currentLine(samples: Sample[], offset: number): string {
  return toPath(
    samples.map((s) => {
      const drift = Math.sin(s.travelled / 170 + offset * 9) * 0.05
      const across = (offset + drift) * s.half
      return { x: s.x + s.nx * across, y: s.y + s.ny * across }
    }),
  )
}

// Where the river is at a given height on the page, and how much it leans there (in degrees).
// across: half of its width, measured horizontally. In a slanted part that is more than "half".
export function riverAt(samples: Sample[], y: number) {
  let low = 0
  let high = samples.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (samples[middle].y < y) low = middle + 1
    else high = middle
  }
  const sample = samples[low]
  return {
    x: sample.x,
    half: sample.half,
    across: sample.half / Math.max(0.35, Math.abs(sample.nx)),
    tilt: Math.max(-16, Math.min(16, sample.ny * 18)),
  }
}

// Places for the boats around a text: evenly spread on a frame that is a bit bigger than the text.
export function around(box: Box, count: number, pageWidth: number): Point[] {
  const isNarrow = pageWidth < 640
  const gapX = isNarrow ? 34 : 110
  const gapY = isNarrow ? 62 : 96
  const left = Math.max(40, box.left - gapX)
  const right = Math.min(pageWidth - 40, box.right + gapX)
  const top = box.top - gapY
  const bottom = box.bottom + gapY
  const width = right - left
  const height = bottom - top
  return Array.from({ length: count }, (_, index) => {
    // Walk along the frame, clockwise, starting in the middle of the upper side.
    let way = ((index / count) * 2 * (width + height) + width / 2) % (2 * (width + height))
    if (way < width) return { x: left + way, y: top }
    way -= width
    if (way < height) return { x: right, y: top + way }
    way -= height
    if (way < width) return { x: right - way, y: bottom }
    return { x: left, y: bottom - (way - width) }
  })
}
