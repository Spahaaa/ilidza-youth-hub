import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { Creases } from '@/components/common/Paper'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n'
import { cn } from '@/lib/utils'
import type { HelpStatus } from '@/types'

// One request, told with the real statuses of the app
export const STOPS: { status: HelpStatus; time: TranslationKey; title: TranslationKey; text: TranslationKey }[] = [
  { status: 'pending', time: 'home.pendingTime', title: 'home.pendingTitle', text: 'home.pendingText' },
  { status: 'open', time: 'home.openTime', title: 'home.openTitle', text: 'home.openText' },
  { status: 'matched', time: 'home.matchedTime', title: 'home.matchedTitle', text: 'home.matchedText' },
  { status: 'completed', time: 'home.completedTime', title: 'home.completedTitle', text: 'home.completedText' },
]

interface StopProps {
  status: HelpStatus
  time: TranslationKey
  title: TranslationKey
  text: TranslationKey
  onLeft: boolean
}

// One moment of the story on the bank. The river bends to the other side, where the boat passes.
export function Stop({ status, time, title, text, onLeft }: StopProps) {
  const { t } = useI18n()
  const still = useReducedMotion()
  return (
    // The row is what we watch: a folded sheet has no visible area, so it would never open.
    <motion.li
      className={cn('flex items-center', !onLeft && 'flex-row-reverse')}
      initial={still ? 'open' : 'folded'}
      whileInView="open"
      viewport={{ once: true, amount: 0.45 }}
    >
      <Unfold className={cn('w-[70%] shrink-0 md:w-[48%]', onLeft ? '-rotate-1' : 'rotate-1')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">{t(time)}</span>
          <StatusBadge kind="help" status={status} />
        </div>
        <h3 className="mt-8 display text-[min(2.5rem,10.5vw)] sm:text-6xl lg:mt-12 lg:text-7xl">{t(title)}</h3>
        <p className="mt-4 text-pretty sm:text-lg">{t(text)}</p>
      </Unfold>
      {/* Next to the sheet, and on phones also next to its lower edge, so that the boats turn after it. */}
      <span className="flex flex-1 flex-col items-center justify-around self-stretch">
        <span data-river={status === 'matched' ? 'meeting' : 'bend'} className="size-px" />
        <span data-river="bend" className="size-px md:hidden" />
      </span>
    </motion.li>
  )
}

const EASE = [0.2, 0.8, 0.25, 1] as const

const unfold = {
  folded: { clipPath: 'inset(50% 0% 50% 0%)' },
  open: { clipPath: 'inset(-20% -10% -30% -10%)' },
}

// A sheet of paper that opens along its middle crease when its row scrolls into view.
function Unfold({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div
      variants={unfold}
      transition={{ duration: 0.8, ease: EASE }}
      className={cn('floating relative bg-card p-5 sm:p-9', className)}
    >
      <Creases />
      <div className="relative">{children}</div>
    </motion.div>
  )
}
