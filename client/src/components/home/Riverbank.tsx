import type { ReactNode } from 'react'
import { riverAt } from './riverGeometry'
import type { Box, RiverShape } from './riverGeometry'

const INK = '#13233a'
const GREEN = '#0e7c6b'

type Kind = 'reeds' | 'stones' | 'tree' | 'swan' | 'fish'

const sizes: Record<Kind, { width: number; height: number }> = {
  reeds: { width: 46, height: 62 },
  stones: { width: 64, height: 28 },
  tree: { width: 84, height: 112 },
  swan: { width: 54, height: 46 },
  fish: { width: 46, height: 18 },
}

// What stands along the river, again and again in this order. "inWater" things swim near a bank.
const ORDER: Kind[] = ['reeds', 'fish', 'stones', 'tree', 'reeds', 'swan', 'tree', 'stones', 'fish', 'reeds']
const inWater: Kind[] = ['swan', 'fish']

interface Thing extends Box {
  kind: Kind
  flip: boolean
}

const overlaps = (a: Box, b: Box, gap: number) =>
  a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap

// Finds free places by itself: next to the water, never on a text. So it fits every screen size
// and both languages, and nobody has to position anything by hand.
function arrange({ samples, width, lakeY, spring, keepClear }: RiverShape): Thing[] {
  const isNarrow = width < 640
  const scale = isNarrow ? 0.66 : 1
  const distanceBetween = isNarrow ? 130 : 210
  const order = isNarrow ? ORDER.filter((kind) => kind !== 'tree') : ORDER // trees need too much space
  const things: Thing[] = []
  let next = 0

  // Look for a free place every 20 pixels. After finding one, leave some space.
  for (let y = spring.y + (isNarrow ? 190 : 230); y < lakeY - 130; y += 20) {
    const kind = order[next % order.length]
    const size = { width: sizes[kind].width * scale, height: sizes[kind].height * scale }
    const river = riverAt(samples, y)
    // Try one bank, then the other.
    for (const side of next % 2 === 0 ? [1, -1] : [-1, 1]) {
      const distance = inWater.includes(kind) ? river.across * 0.66 : river.across + size.width / 2 + 12 * scale
      const x = river.x + side * distance
      const thing = {
        kind,
        flip: side < 0,
        left: x - size.width / 2,
        right: x + size.width / 2,
        top: y - size.height / 2,
        bottom: y + size.height / 2,
      }
      const isOnPage = thing.left > 6 && thing.right < width - 6
      const isDry = inWater.includes(kind) || !touchesWater(samples, thing)
      const isFree = !keepClear.some((box) => overlaps(thing, box, 16))
      if (isOnPage && isDry && isFree) {
        things.push(thing)
        next++
        y += distanceBetween
        break
      }
    }
  }
  return things
}

// In a bend, the river can be wider at the top or the bottom of a thing than in its middle.
function touchesWater(samples: RiverShape['samples'], box: Box): boolean {
  return [box.top, box.bottom].some((y) => {
    const river = riverAt(samples, y)
    return box.left < river.x + river.across + 4 && box.right > river.x - river.across - 4
  })
}

// Quiet details along the river, like at the spring of the Bosna: reeds, stones, trees, a swan.
// Thin lines in the colors of the page, so that they never compete with the texts.
export function Riverbank({ shape }: { shape: RiverShape }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {arrange(shape).map(({ kind, flip, left, right, top, bottom }) => (
        <svg
          key={`${left} ${top}`}
          viewBox={`0 0 ${sizes[kind].width} ${sizes[kind].height}`}
          className={`absolute overflow-visible ${kind === 'reeds' ? 'river-sway' : ''}`}
          style={{ left, top, width: right - left, height: bottom - top, scale: flip ? '-1 1' : undefined }}
        >
          {drawings[kind]}
        </svg>
      ))}
    </div>
  )
}

const drawings: Record<Kind, ReactNode> = {
  reeds: (
    <g fill="none" strokeLinecap="round">
      <path d="M22 60Q20 34 24 10M28 60Q30 40 38 22M16 60Q14 42 6 28M32 60Q36 50 43 44M12 60Q8 52 3 49" stroke={GREEN} strokeWidth="2" />
      <path d="M24 12V3M38 24l2-8" stroke={INK} strokeWidth="4.5" />
    </g>
  ),
  stones: (
    <g fill="#e9dfc8" stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
      <path d="M4 25Q4 12 17 11T33 25Z" />
      <path d="M26 25Q27 5 42 5T58 25Z" />
      <path d="M50 25q1-8 7-8t6 8Z" />
      <path d="M36 12q4-3 9-2" fill="none" opacity=".4" />
    </g>
  ),
  tree: (
    <g fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M42 110V58M42 84 28 68M42 76l13-14" />
      <path
        d="M42 4c13 0 19 8 19 15 11 0 18 8 18 18 0 12-9 19-20 19-4 6-10 8-17 8s-13-2-17-8C14 56 5 49 5 37c0-10 7-18 18-18 0-7 6-15 19-15Z"
        fill={GREEN}
        fillOpacity=".14"
      />
      <path d="M26 110h32" opacity=".5" />
    </g>
  ),
  // Folded from paper, like the boats
  swan: (
    <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
      <path d="M6 40 20 22l28-8-8 26Z" fill="#fff" />
      <path d="M20 22 40 40 48 14Z" fill="#dfe6e4" />
      <path d="M6 40 14 12l6 10Z" fill="#fff" />
      <path d="M14 12 3 14l8-8Z" fill="#f2a93b" />
    </g>
  ),
  fish: <path d="M2 9Q16-3 32 8l11-7-3 8 3 8-11-7Q16 21 2 9Z" fill="#0a4f47" opacity=".38" />,
}
