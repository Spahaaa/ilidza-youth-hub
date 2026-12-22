import { ArrowLeft, CalendarX, MapPin, UserRound, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { MessagePage } from '@/components/common/MessagePage'
import { ReportButton } from '@/components/common/ReportButton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { StoneBridge } from '@/components/home/StoneBridge'
import { AdminActions, OrganizerActions, TakePart } from '@/components/initiatives/InitiativeActions'
import { isAwaiting, isUpcoming } from '@/components/initiatives/InitiativeCard'
import { ParticipantList } from '@/components/initiatives/ParticipantList'
import { PageShell } from '@/components/layout/PageShell'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { ApiError, api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import type { InitiativeDetail } from '@/types'

export function InitiativeDetailPage() {
  const { t } = useI18n()
  const d = useDemoText()
  const id = Number(useParams().id)
  const { data: initiative, error, loading, reload } = useFetch(() => api.initiatives.get(id), [id])

  if (error instanceof ApiError && error.status === 404) {
    return (
      <MessagePage
        tabTitle={t('actions.notFoundPage')}
        icon={CalendarX}
        title={t('actions.notFoundTitle')}
        text={t('actions.notFoundText')}
      />
    )
  }
  return (
    <PageShell title={initiative && !loading ? d(initiative.title) : t('actions.title')}>
      <Link
        to="/actions"
        className="mb-6 inline-flex h-10 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t('actions.allActions')}
      </Link>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading || !initiative ? (
        <LoadingState variant="detail" />
      ) : (
        <InitiativeView initiative={initiative} onChanged={reload} />
      )}
    </PageShell>
  )
}

// The viewer flags come from the server and decide what each person sees.
function InitiativeView({ initiative, onChanged }: { initiative: InitiativeDetail; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { status, viewer, adminNote } = initiative
  const isActive = status === 'pending' || status === 'approved'

  return (
    <>
      {/* The most important button is in the first block, above the bridge. */}
      <Hero initiative={initiative}>
        {!viewer.isCreator && isUpcoming(initiative) && <TakePart initiative={initiative} onChanged={onChanged} />}
        {viewer.isCreator && isActive && <OrganizerActions initiative={initiative} onChanged={onChanged} />}
      </Hero>

      {status === 'pending' && <p className="mt-5 text-lg text-pretty">{t('actions.pendingHint')}</p>}
      {isAwaiting(initiative) && <p className="mt-5 text-lg text-pretty">{t('actions.awaitingHint')}</p>}
      {adminNote && (
        <div className="mt-5 rounded-2xl border border-accent bg-accent/10 p-5">
          <h2 className="text-base">{t('help.adminNote')}</h2>
          <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{d(adminNote)}</p>
        </div>
      )}

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="sr-only">{t('actions.description')}</h2>
            <p className="text-lg leading-relaxed whitespace-pre-wrap wrap-anywhere">{d(initiative.description)}</p>
          </section>
          {(viewer.isCreator || viewer.isAdmin) && status !== 'pending' && status !== 'rejected' && (
            <ParticipantList initiative={initiative} />
          )}
        </div>

        <aside className="space-y-5 empty:hidden">
          {initiative.attendedCount !== null && (
            <Summary signedUp={initiative.participantCount} attended={initiative.attendedCount} />
          )}
          {viewer.isAdmin && isActive && <AdminActions initiative={initiative} onChanged={onChanged} />}
          {!viewer.isCreator && !viewer.isAdmin && <ReportButton kind="initiative" id={initiative.id} />}
        </aside>
      </div>
    </>
  )
}

// The date in large type above the water, with the stone bridge: our picture for community actions
function Hero({ initiative, children }: { initiative: InitiativeDetail; children: ReactNode }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDateBlock, formatDateTime } = useFormat()
  const { day, month, year, time } = formatDateBlock(initiative.eventDate)
  const { capacity, participantCount } = initiative

  function spots() {
    if (capacity === null) return t('actions.noLimit')
    const left = Math.max(0, capacity - participantCount)
    return left === 0 ? t('actions.full') : t('actions.spotsLeft', { count: left })
  }

  return (
    <header className="overflow-hidden rounded-2xl bg-deep text-white">
      <div className="grid gap-8 p-6 sm:p-9 md:grid-cols-[auto_1fr] md:gap-10 lg:grid-cols-[auto_1fr_17rem]">
        <time dateTime={initiative.eventDate} className="flex items-end gap-4 md:block">
          <span className="sr-only">{formatDateTime(initiative.eventDate)}</span>
          <span aria-hidden className="block font-heading text-8xl leading-[0.8] font-bold tracking-tighter md:text-[9rem]">
            {day}
          </span>
          <span aria-hidden className="block text-lg leading-tight font-semibold md:mt-5 md:text-xl">
            {month} {year}
            <span className="block font-normal">{time}</span>
          </span>
        </time>
        <div className="min-w-0">
          <StatusBadge kind="initiative" status={initiative.status} />
          <h1 className="mt-4 text-4xl leading-[1.02] wrap-anywhere lg:text-5xl">{d(initiative.title)}</h1>
          <ul className="mt-6 space-y-2.5">
            <Fact icon={MapPin}>{d(initiative.location)}</Fact>
            <Fact icon={UserRound}>
              {t('actions.organizer')} <span className="font-semibold">{initiative.creator.displayName}</span>
            </Fact>
            <Fact icon={UsersRound}>
              {t('actions.signedUp', { count: participantCount })}
              {isUpcoming(initiative) && ` · ${spots()}`}
            </Fact>
          </ul>
        </div>
        <div className="relative z-10 text-foreground empty:hidden md:col-span-2 lg:col-span-1">{children}</div>
      </div>
      <StoneBridge className="block h-20 w-full sm:-mt-8 sm:aspect-[1200/260] sm:h-auto" />
    </header>
  )
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </li>
  )
}

// The result of it all: how many people came
function Summary({ signedUp, attended }: { signedUp: number; attended: number }) {
  const { t } = useI18n()
  return (
    <section className="rounded-2xl bg-sandstone p-6">
      <p>
        <span className="block font-heading text-8xl leading-none font-bold tracking-tighter">{attended}</span>
        <span className="mt-2 block text-xl font-semibold">{t('actions.cameCount', { count: attended })}</span>
      </p>
      <p className="mt-4 border-t border-foreground/25 pt-4">{t('actions.summary', { signedUp, attended })}</p>
    </section>
  )
}
