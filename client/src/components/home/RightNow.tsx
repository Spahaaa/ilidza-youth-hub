import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Creases } from '@/components/common/Paper'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { useDemoText } from '@/lib/demoText'
import { cn } from '@/lib/utils'
import type { InitiativeListItem, Stats } from '@/types'
import { PaperBoat } from './PaperBoat'

const MAX_BOATS = 6 // more would not fit in one row

interface RightNowProps {
  stats: Stats | undefined
  nextAction: InitiativeListItem | undefined
  className?: string
}

// What is happening on the site at this moment, on a sheet of paper next to the big title.
// One white boat for every request that waits for help, one amber boat for every volunteer.
export function RightNow({ stats, nextAction, className }: RightNowProps) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatShortDate } = useFormat()
  const open = stats?.help.open
  const volunteers = stats?.help.activeVolunteers
  return (
    <section aria-label={t('home.rightNow')} className={cn('floating relative bg-card', className)}>
      <Creases />
      <div className="relative grid divide-y divide-foreground/15 lg:grid-cols-[1fr_1fr_1.35fr] lg:divide-x lg:divide-y-0">
        <Fact to="/help" picture={<Boats count={open} />} value={open ?? '–'}>
          {t('home.waiting', { count: open ?? 0 })}
        </Fact>
        <Fact to="/impact" picture={<Boats count={volunteers} amber />} value={volunteers ?? '–'}>
          {t('home.helping', { count: volunteers ?? 0 })}
        </Fact>
        {nextAction ? (
          <Fact to={`/actions/${nextAction.id}`} picture={t('home.nextActions')} value={formatShortDate(nextAction.eventDate)} small>
            {d(nextAction.title)}
          </Fact>
        ) : (
          <Fact to="/actions" picture={t('home.nextActions')} value={t('actions.propose')} small>
            {t('home.noNextAction')}
          </Fact>
        )}
      </div>
    </section>
  )
}

interface FactProps {
  to: string
  picture: ReactNode // boats, or a short text
  value: ReactNode
  small?: boolean // for a date instead of a number
  children: string
}

function Fact({ to, picture, value, small = false, children }: FactProps) {
  return (
    <Link
      to={to}
      className="group block min-w-0 px-4 py-3 outline-none hover:bg-sandstone/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
    >
      <span className="flex h-5 items-end gap-1 text-sm font-medium text-muted-foreground">{picture}</span>
      <span
        className={cn(
          'mt-1 block font-heading leading-none font-bold tracking-tight',
          small ? 'text-2xl' : 'text-3xl tabular-nums',
        )}
      >
        {value}
      </span>
      <span className="mt-1 line-clamp-3 text-sm leading-snug wrap-anywhere underline-offset-4 group-hover:underline">
        {children}
      </span>
    </Link>
  )
}

function Boats({ count = 0, amber = false }: { count?: number; amber?: boolean }) {
  return Array.from({ length: Math.min(count, MAX_BOATS) }, (_, index) => (
    <PaperBoat key={index} amber={amber} className="h-5 w-auto" />
  ))
}
