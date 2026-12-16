import { animate, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useFormat } from '@/hooks/useFormat'

// A number that counts up from zero, once, when it appears on the screen.
// When new data arrives later, it simply shows the new number.
export function CountUp({ value }: { value: number }) {
  const { formatNumber } = useFormat()
  const still = useReducedMotion()
  const element = useRef<HTMLSpanElement>(null)
  const isInView = useInView(element, { once: true })
  const hasCounted = useRef(false)
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (!isInView || hasCounted.current) return
    const counting = animate(0, value, {
      duration: 1.2,
      ease: 'easeOut',
      onUpdate: (current) => setShown(Math.floor(current)),
      onComplete: () => {
        hasCounted.current = true
        setShown(value)
      },
    })
    return () => counting.stop()
  }, [isInView, value])

  return (
    <span ref={element}>
      <span aria-hidden>{formatNumber(still || hasCounted.current ? value : shown)}</span>
      <span className="sr-only">{formatNumber(value)}</span>
    </span>
  )
}
