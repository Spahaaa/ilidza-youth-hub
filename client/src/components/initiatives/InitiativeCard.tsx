import { MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import type { InitiativeListItem } from '@/types'

// Only for showing things in the right place. The server decides what is allowed.
export const isUpcoming = ({ status, eventDate }: InitiativeListItem) =>
  status === 'approved' && new Date(eventDate) > new Date()
export const isAwaiting = (initiative: InitiativeListItem) =>
  initiative.status === 'approved' && !isUpcoming(initiative)

interface InitiativeCardProps {
  initiative: InitiativeListItem
  heading?: 'h2' | 'h3'
  role?: 'organizer' | 'participant' // on "My activity"
}

// The title's link covers the whole card, so a click anywhere opens it.
export function InitiativeCard({ initiative, heading: Heading = 'h3', role }: InitiativeCardProps) {
  const { t } = useI18n()
  const awaiting = isAwaiting(initiative)
  return (
    <article
      className={cn(
        'relative flex h-full gap-4 rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-5 sm:p-5',
        awaiting ? 'bg-muted/60' : 'bg-card shadow-sm hover:shadow-md',
      )}
    >
      <DateBlock iso={initiative.eventDate} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap gap-2">
          <StatusBadge kind="initiative" status={initiative.status} />
          {role && (
            <Badge variant="outline" className="h-6 border-foreground/40 px-2.5">
              {t(role === 'organizer' ? 'actions.roleOrganizer' : 'actions.roleParticipant')}
            </Badge>
          )}
        </div>
        <Heading className="mt-3 text-2xl leading-tight wrap-anywhere">
          <Link to={`/actions/${initiative.id}`} className="outline-none after:absolute after:inset-0">
            {initiative.title}
          </Link>
        </Heading>
        <p className="mt-2 flex gap-1.5 wrap-anywhere text-muted-foreground">
          <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
          {initiative.location}
        </p>
        {awaiting && <p className="mt-2 text-sm">{t('actions.awaitingHint')}</p>}
        <SignedUp initiative={initiative} />
      </div>
    </article>
  )
}

function DateBlock({ iso }: { iso: string }) {
  const { formatDateBlock, formatDateTime } = useFormat()
  const { day, month, time } = formatDateBlock(iso)
  return (
    <time
      dateTime={iso}
      className="flex w-18 shrink-0 flex-col items-center self-start rounded-xl border-2 border-foreground bg-sandstone py-2.5 sm:w-22"
    >
      <span className="sr-only">{formatDateTime(iso)}</span>
      <span aria-hidden className="font-heading text-4xl leading-none font-bold tracking-tight sm:text-5xl">
        {day}
      </span>
      <span aria-hidden className="mt-1 font-semibold">
        {month}
      </span>
      <span aria-hidden className="text-sm tabular-nums">
        {time}
      </span>
    </time>
  )
}

// "3 / 15 signed up" with a small bar, or "3 signed up" if there is no limit
function SignedUp({ initiative: { participantCount: count, capacity } }: { initiative: InitiativeListItem }) {
  const { t } = useI18n()
  return (
    <div className="mt-auto pt-5 text-sm">
      <p className="font-medium">
        {capacity === null ? t('actions.signedUp', { count }) : t('actions.signedUpOf', { count, capacity })}
      </p>
      {capacity !== null && (
        <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/10">
          <div className="h-full rounded-full bg-primary" style={{ width: `${(count / capacity) * 100}%` }} />
        </div>
      )}
    </div>
  )
}
