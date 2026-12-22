import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { dawn, resetDawn } from '@/components/layout/Backdrop'
import { PaperBoat } from '../PaperBoat'
import { around, riverAt } from './riverGeometry'
import type { RiverShape } from './riverGeometry'

export interface Crew {
  requests: number // white boats
  volunteers: number // amber boats
}

interface BoatPlan {
  amber: boolean
  size: string
  lag: number // how many pixels behind the first boat. Negative: ahead of it
  side: number // -1 is one bank, 0 the middle, 1 the other bank
  joinsAt: number // from this height on, the boat is there
}

// Places around the first two boats, for everybody who joins later
const PLACES = [
  { lag: -104, side: 0.42 },
  { lag: 168, side: -0.45 },
  { lag: -88, side: -0.5 },
  { lag: 186, side: 0.4 },
  { lag: -172, side: -0.02 },
  { lag: 250, side: 0 },
]

// Amina's boat starts alone and Lejla joins where the two are matched. After the story come all
// the others: one boat for every further request and volunteer in the database, up to six.
function planFleet(shape: RiverShape, { requests, volunteers }: Crew): BoatPlan[] {
  const isNarrow = shape.width < 640
  const scale = isNarrow ? 0.62 : 1
  // The first two boats are already Amina and Lejla. The volunteers join first, so that they
  // aren't left out when there are many requests.
  const places = PLACES.slice(0, isNarrow ? 4 : PLACES.length)
  const amberCount = Math.max(0, volunteers - 1)
  const whiteCount = Math.max(0, requests - 1)
  return [
    { amber: false, size: 'w-14 md:w-32', lag: 0, side: 0, joinsAt: -Infinity },
    { amber: true, size: 'w-11 md:w-24', lag: 92 * (isNarrow ? 0.75 : 1), side: isNarrow ? 0 : 0.28, joinsAt: shape.meetingY },
    ...places.slice(0, amberCount + whiteCount).map((place, index) => ({
      amber: index < amberCount,
      size: 'w-8 md:w-14',
      lag: place.lag * scale,
      side: place.side,
      joinsAt: shape.crowdY + index * 45,
    })),
  ]
}

// The boats stay at 60% of the screen height, so they sail down the river as the reader scrolls.
// The browser itself holds them there (position: sticky), so they never lag behind.
// We only move them sideways. At the end of the river they gather around the goal on the lake.
export function Fleet({ container, shape, crew }: { container: RefObject<HTMLDivElement | null>; shape: RiverShape; crew: Crew }) {
  const still = useReducedMotion() ?? false
  const leader = useRef<HTMLDivElement>(null)
  const first = shape.spring.y + shape.samples[0].half + 110
  const last = Math.max(first, shape.lakeY - 190)

  const y = useMotionValue(first) // of the first boat, on the page
  const tilt = useMotionValue(0)
  const smoothTilt = useSpring(tilt, { stiffness: 120, damping: 20 })
  const [progress, setProgress] = useState({ joined: 1, hasArrived: false })

  const { requests, volunteers } = crew
  const boats = useMemo(() => planFleet(shape, { requests, volunteers }), [shape, requests, volunteers])
  const places = around(shape.goal, boats.length, shape.width)

  useEffect(() => {
    function update() {
      if (!container.current || !leader.current) return
      const top = container.current.getBoundingClientRect().top
      const now = leader.current.getBoundingClientRect().top - top
      // They wait at the end of the river until the goal can be seen.
      const hasArrived = now >= last - 2 && top + shape.goal.y < window.innerHeight * 0.95
      y.set(now)
      tilt.set(hasArrived ? 0 : riverAt(shape.samples, now).tilt)
      dawn.set((now - first) / (last - first)) // mist at the spring, sunrise at the lake
      const joined = boats.filter((boat) => now >= boat.joinsAt).length
      setProgress((old) => (old.joined === joined && old.hasArrived === hasArrived ? old : { joined, hasArrived }))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      resetDawn()
    }
  }, [container, shape, first, last, boats, y, tilt])

  return boats.map((boat, index) => (
    <Boat
      key={index}
      plan={boat}
      index={index}
      anchor={index === 0 ? leader : undefined}
      shape={shape}
      first={first}
      last={last}
      leaderY={y}
      rotate={still ? tilt : smoothTilt}
      hasJoined={index < progress.joined}
      place={progress.hasArrived ? places[index] : null}
      still={still}
    />
  ))
}

interface BoatProps {
  plan: BoatPlan
  index: number
  anchor?: RefObject<HTMLDivElement | null> // the first boat tells us how far the reader has come
  shape: RiverShape
  first: number
  last: number
  leaderY: MotionValue<number>
  rotate: MotionValue<number>
  hasJoined: boolean
  place: { x: number; y: number } | null // on the lake, once they have arrived
  still: boolean
}

function Boat({ plan, index, anchor, shape, first, last, leaderY, rotate, hasJoined, place, still }: BoatProps) {
  const { amber, size, lag, side } = plan
  const xAt = (leader: number) => {
    const here = riverAt(shape.samples, leader - lag)
    return here.x + side * here.half
  }
  const x = useTransform(leaderY, xAt)
  return (
    // In front of the sheets of paper. The bridge has z-20, so the boats pass behind its stones.
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 z-10"
      style={{ top: first - lag, height: last - first }}
    >
      <div ref={anchor} className="sticky size-0" style={{ top: `calc(60svh - ${lag}px)` }}>
        <motion.div style={{ x }} className="size-0">
          <motion.div
            className="size-0"
            initial={false}
            animate={{ x: place ? place.x - xAt(last) : 0, y: place ? place.y - (last - lag) : 0 }}
            transition={{ duration: still ? 0 : 1.6, delay: still || !place ? 0 : index * 0.09, ease: [0.4, 0, 0.2, 1] }}
          >
            <motion.div style={{ rotate }} className="size-0">
              <motion.div
                className="relative size-0"
                initial={false}
                animate={{ opacity: hasJoined ? 1 : 0, scale: hasJoined ? 1 : 0.4 }}
                transition={{ duration: still ? 0 : 0.5 }}
              >
                <Ripples className={size} />
                <PaperBoat
                  amber={amber}
                  className={`river-bob absolute max-w-none -translate-1/2 ${size}`}
                  style={{ animationDelay: `${-0.7 * index}s` }}
                />
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}

// Soft rings where the hull touches the water
function Ripples({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 120 92" className={`absolute max-w-none -translate-1/2 overflow-visible ${className}`}>
      <g fill="none" stroke="#bfeee2">
        <ellipse cx="60" cy="78" rx="62" ry="13" strokeWidth="2.5" opacity=".45" />
        <ellipse cx="60" cy="79" rx="82" ry="20" strokeWidth="2" opacity=".22" />
      </g>
    </svg>
  )
}
