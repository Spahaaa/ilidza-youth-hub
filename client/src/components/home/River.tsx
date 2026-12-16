import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { PaperBoat } from './PaperBoat'
import { currentLine, riverAt, riverShape, sampleRiver } from './riverGeometry'
import type { Sample } from './riverGeometry'

const LINE_OFFSETS = [-0.82, -0.6, -0.36, -0.12, 0.14, 0.38, 0.62, 0.84]

interface Shape {
  width: number
  height: number
  spring: { x: number; y: number; radius: number }
  samples: Sample[]
  meetingY: number // from here on, the volunteer's boat sails along
  lakeY: number // where the river reaches the lake
}

// Draws a river behind its children. It starts at the element marked data-river="spring" and
// flows through every other data-river element, so the layout (CSS) decides where it bends.
export function River({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null)
  const [shape, setShape] = useState<Shape | null>(null)
  const still = useReducedMotion()

  useEffect(() => {
    const root = container.current
    if (!root) return

    function measure() {
      const box = root!.getBoundingClientRect()
      const markers = [...root!.querySelectorAll<HTMLElement>('[data-river]')]
        .filter((element) => element.getClientRects().length > 0) // some are hidden on phones
        .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          kind: element.dataset.river,
          size: rect.width,
          x: rect.left - box.left + rect.width / 2,
          y: rect.top - box.top + rect.height / 2,
        }
      })
      const spring = markers.find((marker) => marker.kind === 'spring')
      if (!spring || markers.length < 2) return
      const width = Math.max(76, Math.min(200, box.width * 0.15))
      setShape({
        width: box.width,
        height: box.height,
        spring: { x: spring.x, y: spring.y, radius: spring.size / 2 },
        samples: sampleRiver(markers, width, spring.size * 0.3),
        meetingY: markers.find((marker) => marker.kind === 'meeting')?.y ?? Infinity,
        lakeY: markers.find((marker) => marker.kind === 'lake')?.y ?? box.height,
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
                <stop offset="0" stopColor="#12a08a" />
                <stop offset=".45" stopColor="#0e7c6b" />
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
            <circle cx={shape.spring.x} cy={shape.spring.y} r={shape.spring.radius} fill="#12a08a" />
          </motion.svg>
          <Glints samples={shape.samples} />
          <Boats container={container} shape={shape} />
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

const BEHIND = 92 // the volunteer's boat sails this many pixels behind

// The boats stay at 60% of the screen height, so they sail down the river as the reader scrolls.
// The browser itself holds them there (position: sticky), so they never lag behind.
// We only move them sideways, to the middle of the river.
function Boats({ container, shape }: { container: React.RefObject<HTMLDivElement | null>; shape: Shape }) {
  const still = useReducedMotion()
  const [met, setMet] = useState(false)
  const boat = useRef<HTMLDivElement>(null)
  const friend = useRef<HTMLDivElement>(null)
  const x = useMotionValue(shape.spring.x)
  const friendX = useMotionValue(shape.spring.x)
  const tilt = useMotionValue(0)
  const smoothTilt = useSpring(tilt, { stiffness: 120, damping: 20 })

  const first = shape.spring.y + shape.samples[0].half + 110
  const last = Math.max(first, shape.lakeY - 190)

  useEffect(() => {
    function update() {
      if (!container.current || !boat.current || !friend.current) return
      const top = container.current.getBoundingClientRect().top
      const y = boat.current.getBoundingClientRect().top - top
      const here = riverAt(shape.samples, y)
      x.set(here.x)
      tilt.set(here.tilt)
      friendX.set(riverAt(shape.samples, friend.current.getBoundingClientRect().top - top).x + 26)
      setMet(y > shape.meetingY)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [container, shape, x, friendX, tilt])

  const rotate = still ? tilt : smoothTilt
  // In front of the sheets of paper. The bridge has z-20, so the boats pass behind its stones.
  const lane = 'pointer-events-none absolute left-0 z-10'
  const centered = 'river-bob absolute max-w-none -translate-1/2' // its middle is exactly on the river
  return (
    <>
      <div aria-hidden className={lane} style={{ top: first - BEHIND, height: last - first }}>
        <div ref={friend} className="sticky h-0" style={{ top: `calc(60svh - ${BEHIND}px)` }}>
          <motion.div style={{ x: friendX, rotate }} className="size-0">
            <motion.div
              className="size-0"
              initial={false}
              animate={{ opacity: met ? 1 : 0, scale: met ? 1 : 0.4 }}
              transition={{ duration: still ? 0 : 0.5 }}
            >
              <PaperBoat amber className={`${centered} w-12 [animation-delay:-1.4s] md:w-24`} />
            </motion.div>
          </motion.div>
        </div>
      </div>
      <div aria-hidden className={lane} style={{ top: first, height: last - first }}>
        <div ref={boat} className="sticky top-[60svh] h-0">
          <motion.div style={{ x, rotate }} className="size-0">
            <PaperBoat className={`${centered} w-16 md:w-32`} />
          </motion.div>
        </div>
      </div>
    </>
  )
}
