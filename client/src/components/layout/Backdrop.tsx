import { motion, motionValue } from 'motion/react'

const CALM = 0.3

// How warm the sky is: 0 is cool mist over the water, 1 is sunrise.
// On the home page it gets warmer while the boats sail towards their goal.
export const dawn = motionValue(CALM)
export const resetDawn = () => dawn.set(CALM)

// The soft gradient behind every page: morning mist, and a warm light that can rise.
// Two fixed layers, of which only the opacity changes, so it costs almost nothing while scrolling.
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-background">
      <div className="backdrop-mist absolute inset-0" />
      <motion.div className="backdrop-dawn absolute inset-0" style={{ opacity: dawn }} />
    </div>
  )
}
