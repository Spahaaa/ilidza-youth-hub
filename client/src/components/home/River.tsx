import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Fleet } from './Fleet'
import type { Crew } from './Fleet'
import { Riverbank } from './Riverbank'
import { currentLine, riverShape, sampleRiver } from './riverGeometry'
import type { RiverShape, Sample } from './riverGeometry'

// No reeds or trees on these
const KEEP_CLEAR = 'h1, h2, h3, p, a, dl, li > div, section[aria-label]'

const LINE_OFFSETS = [-0.82, -0.6, -0.36, -0.12, 0.14, 0.38, 0.62, 0.84]

// Draws a river behind its children. It starts at the element marked data-river="spring" and
// flows through every other data-river element, so the layout (CSS) decides where it bends.
// "meeting" and "crowd" are where other boats join, "goal" is where they all gather.
export function River({ crew, children }: { crew: Crew; children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null)
  const [shape, setShape] = useState<RiverShape | null>(null)
  const still = useReducedMotion()

  useEffect(() => {
    const root = container.current
    if (!root) return

    function measure() {
      const box = root!.getBoundingClientRect()
      const boxesOf = (selector: string) =>
        [...root!.querySelectorAll<HTMLElement>(selector)]
          .filter((element) => element.getClientRects().length > 0) // some are hidden on phones
          .map((element) => {
            const rect = element.getBoundingClientRect()
            const left = rect.left - box.left
            const top = rect.top - box.top
            return {
              kind: element.dataset.river,
              size: rect.width,
              left,
              right: left + rect.width,
              top,
              bottom: top + rect.height,
              x: left + rect.width / 2,
              y: top + rect.height / 2,
            }
          })
      const all = boxesOf('[data-river]')
      const find = (kind: string) => all.find((marker) => marker.kind === kind)
      const markers = all.filter((marker) => marker.kind !== 'goal')
      const spring = find('spring')
      const goal = find('goal')
      if (!spring || !goal || markers.length < 2) return
      const width = Math.max(76, Math.min(200, box.width * 0.15))
      setShape({
        width: box.width,
        height: box.height,
        spring: { x: spring.x, y: spring.y, radius: spring.size / 2 },
        samples: sampleRiver(markers, width, spring.size * 0.3),
        meetingY: find('meeting')?.y ?? Infinity,
        crowdY: find('crowd')?.y ?? Infinity,
        lakeY: find('lake')?.y ?? box.height,
        goal,
        keepClear: boxesOf(KEEP_CLEAR),
      })
    }

    const observer = new ResizeObserver(measure) // also fires when the language changes the layout
    observer.observe(root)
    void document.fonts.ready.then(measure)
    return () => observer.disconnect()
  }, [])

  // When the page opens, the water runs from the spring to the bottom of the screen.
  const below = shape ? shape.height - shape.spring.y : 0
  const hidden = `inset(0 0 ${below - 20}px 0)`
  const pour = still
    ? {}
    : {
        initial: { clipPath: hidden },
        animate: {
          clipPath: [hidden, `inset(0 0 ${Math.max(0, below - 700)}px 0)`, 'inset(0 0 0px 0)'],
          transitionEnd: { clipPath: 'none' }, // a leftover clip would slow down scrolling
        },
        transition: { duration: 1.5, times: [0, 0.97, 1], ease: 'easeInOut' as const },
      }

  return (
    <div ref={container} className="relative isolate -mb-10 overflow-clip md:-mb-16">
      {shape && (
        <>
          <motion.svg
            aria-hidden
            width={shape.width}
            height={shape.height}
            className="pointer-events-none absolute inset-0 -z-10 will-change-transform"
            {...pour}
          >
            <defs>
              <linearGradient id="river-water" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2cc4aa" />
                <stop offset=".42" stopColor="#108a76" />
                <stop offset="1" stopColor="#0a4f47" />
              </linearGradient>
              <linearGradient id="river-lines" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={shape.height}>
                <stop offset="0" stopColor="#bfeee2" stopOpacity=".45" />
                <stop offset={(shape.lakeY - 160) / shape.height} stopColor="#bfeee2" stopOpacity=".4" />
                <stop offset={shape.lakeY / shape.height} stopColor="#bfeee2" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[7.5, 5.2, 3.3, 1.9].map((size) => (
              <circle
                key={size}
                cx={shape.spring.x}
                cy={shape.spring.y}
                r={shape.spring.radius * size}
                className="fill-none stroke-primary"
                strokeWidth="2"
                opacity={0.75 / size + 0.08}
              />
            ))}
            <path d={riverShape(shape.samples)} fill="url(#river-water)" />
            <g fill="none" stroke="url(#river-lines)" strokeLinecap="round">
              {LINE_OFFSETS.map((offset) => (
                <path key={offset} d={currentLine(shape.samples, offset)} strokeWidth="1.25" />
              ))}
            </g>
            <circle cx={shape.spring.x} cy={shape.spring.y} r={shape.spring.radius} fill="#2cc4aa" />
          </motion.svg>
          <Glints samples={shape.samples} />
          <Riverbank shape={shape} />
          <Fleet container={container} shape={shape} crew={crew} />
        </>
      )}
      {children}
    </div>
  )
}

const GLINTS_PER_LINE = 7
const GLINT_SECONDS = 56

// Light on the water. Small separate elements that slide along the current: animating the
// lines of the big drawing itself would make the browser repaint the whole river every frame.
function Glints({ samples }: { samples: Sample[] }) {
  if (useReducedMotion()) return null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {LINE_OFFSETS.filter((_, index) => index % 2 === 0).map((offset, line) => {
        const offsetPath = `path("${currentLine(samples, offset)}")`
        return Array.from({ length: GLINTS_PER_LINE }, (_, index) => (
          <span
            key={`${offset} ${index}`}
            className="river-glint"
            style={{
              offsetPath,
              animationDuration: `${GLINT_SECONDS}s`,
              animationDelay: `${-(index + line * 0.27) * (GLINT_SECONDS / GLINTS_PER_LINE)}s`,
            }}
          />
        ))
      })}
    </div>
  )
}
