import { Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { PaperBoat } from '@/components/home/PaperBoat'
import { useI18n } from '@/i18n'
import { statusLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { HelpRequestDetail, HelpStatus } from '@/types'

// The river flows from left (x = 0) to right (x = 1). It starts as a thread and gets wider.
const HEIGHT = 112 // of the drawing, in pixels
const middle = (x: number) => 66 + 11 * Math.sin(x * 9.4)
const halfWidth = (x: number) => 4 + 22 * x

// Points along the river. offset: -1 is the upper bank, 0 the middle, 1 the lower bank.
const along = (offset: number) =>
  Array.from({ length: 101 }, (_, i) => `${i} ${(middle(i / 100) + offset * halfWidth(i / 100)).toFixed(1)}`)
const WATER = `M${[...along(-1), ...along(1).reverse()].join('L')}Z`
const CURRENTS = [-0.5, 0, 0.5].map((offset) => `M${along(offset).join('L')}`)

function stepsOf({ status, matchedVolunteer }: HelpRequestDetail): HelpStatus[] {
  if (status === 'rejected') return ['pending', 'rejected']
  if (status === 'cancelled') {
    // Without a match we can't tell how far the request got, so we show only what is certain.
    return matchedVolunteer ? ['pending', 'open', 'matched', 'cancelled'] : ['pending', 'cancelled']
  }
  return ['pending', 'open', 'matched', 'completed']
}

// How far the request has come: a small river with the paper boat at the current step.
// From the match on, the volunteer's amber boat sails along. The steps are also there as text.
export function StatusTimeline({ request }: { request: HelpRequestDetail }) {
  const { t } = useI18n()
  const still = useReducedMotion()
  const steps = stepsOf(request)
  const current = steps.indexOf(request.status)
  const x = (current + 0.5) / steps.length // each step has an equal share of the width
  const isStopped = request.status === 'rejected' || request.status === 'cancelled'
  const hasVolunteer = request.status === 'matched' || request.status === 'completed'
  const reached = request.status === 'completed' ? 100 : x * 100 // percent
  const sail = { duration: still ? 0 : 1.2, ease: 'easeInOut' as const }

  return (
    <section aria-label={t('help.progress')} className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div aria-hidden className="relative" style={{ height: HEIGHT }}>
        <Water className={isStopped ? 'text-stone-300' : 'text-primary/20'} />
        {!isStopped && (
          <motion.div
            // Up to the boat the water is dark. After it, the color fades out.
            className="absolute inset-0 mask-[linear-gradient(to_right,black_var(--reached),transparent_calc(var(--reached)+8%))]"
            initial={false}
            animate={{ '--reached': `${reached}%` }}
            transition={sail}
          >
            <Water className="text-primary" />
          </motion.div>
        )}
        <motion.div
          className="absolute"
          initial={false}
          animate={{ left: `${x * 100}%`, top: middle(x) }}
          transition={sail}
        >
          {hasVolunteer && (
            <PaperBoat
              amber
              className="river-bob absolute -top-10 -left-1.5 w-11 max-w-none [animation-delay:-1.4s] sm:-top-13 sm:left-1 sm:w-15"
            />
          )}
          <PaperBoat
            className={cn(
              'absolute -top-9 w-13 max-w-none sm:-top-12 sm:w-18',
              hasVolunteer ? '-left-11 sm:-left-17' : '-left-6.5 sm:-left-9',
              isStopped ? 'rotate-12 opacity-70 grayscale' : 'river-bob',
            )}
          />
        </motion.div>
      </div>
      <ol className="flex border-t">
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className={cn(
              'flex flex-1 items-center justify-center gap-1 px-1 py-3 text-center text-xs sm:gap-1.5 sm:text-base',
              index === current ? 'font-bold' : 'text-muted-foreground',
            )}
          >
            {index < current && (
              <Check role="img" aria-label={t('help.stepDone')} className="size-4 shrink-0 max-sm:sr-only" />
            )}
            {t(statusLabel({ kind: 'help', status: step }))}
          </li>
        ))}
      </ol>
    </section>
  )
}

function Water({ className }: { className: string }) {
  return (
    <svg
      viewBox={`0 0 100 ${HEIGHT}`}
      preserveAspectRatio="none"
      className={cn('absolute inset-0 size-full', className)}
    >
      <path d={WATER} fill="currentColor" />
      {CURRENTS.map((path) => (
        <path key={path} d={path} fill="none" stroke="white" opacity=".35" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}
