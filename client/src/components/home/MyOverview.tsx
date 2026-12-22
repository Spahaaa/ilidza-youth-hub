import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { ErrorState } from '@/components/common/ErrorState'
import { isAwaiting, isUpcoming } from '@/components/initiatives/InitiativeCard'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { cn } from '@/lib/utils'
import type { CurrentUser } from '@/types'

const MAX_ITEMS = 6 // the rest is on "My activity"

interface Item {
  to: string
  what: string // what there is to do, or what is happening
  title: string
  urgent?: boolean // somebody waits for this person
}

async function load(user: CurrentUser) {
  const isAdmin = user.role === 'admin'
  const [mine, volunteering, initiatives, waitingRequests, waitingInitiatives, matches, skills, ideas, reports] = await Promise.all([
    api.help.list({ scope: 'mine' }),
    api.help.list({ scope: 'volunteering' }),
    api.initiatives.list({ scope: 'mine' }),
    isAdmin ? api.help.list({ scope: 'all', status: 'pending' }) : { items: [] },
    isAdmin ? api.initiatives.list({ scope: 'all', status: 'pending' }) : { items: [] },
    isAdmin ? api.admin.matches() : { items: [] },
    isAdmin ? api.skills.list('pending') : { items: [] },
    isAdmin ? api.ideas.list('pending') : { items: [] },
    isAdmin ? api.admin.reports() : { items: [] },
  ])
  return {
    mine: mine.items,
    helping: volunteering.items.filter((request) => request.myOffer?.status === 'accepted'),
    initiatives: initiatives.items,
    toApprove: [waitingRequests, waitingInitiatives, matches, skills, ideas].reduce(
      (sum, { items }) => sum + items.length,
      0,
    ),
    openReports: reports.items.filter((report) => report.status === 'open').length,
  }
}

// The start of the home page for people who are logged in: what waits for them, most urgent first.
export function MyOverview({ user }: { user: CurrentUser }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDateTime } = useFormat()
  const { data, error, reload } = useFetch(() => load(user), [user.id])

  function items(): Item[] {
    if (!data) return []
    const { mine, helping, initiatives, toApprove, openReports } = data
    const request = (id: number) => `/help/${id}`
    const action = (id: number) => `/actions/${id}`
    return [
      ...(openReports > 0
        ? [{
            to: '/admin?tab=reports',
            what: t('admin.reports'),
            title: t('overview.openReports', { count: openReports }),
            urgent: true,
          }]
        : []),
      ...(toApprove > 0
        ? [{ to: '/admin', what: t('overview.approve'), title: t('overview.toApprove', { count: toApprove }), urgent: true }]
        : []),
      ...mine
        .filter((item) => item.status === 'open' && item.offerCount > 0 && !item.awaitsMatch)
        .map((item) => ({
          to: request(item.id),
          what: t('overview.decide', { count: item.offerCount }),
          title: d(item.title),
          urgent: true,
        })),
      ...initiatives
        .filter((item) => isAwaiting(item) && item.creator.id === user.id)
        .map((item) => ({ to: action(item.id), what: t('overview.confirm'), title: d(item.title), urgent: true })),
      ...[...mine, ...helping]
        .filter((item) => item.status === 'matched')
        .map((item) => ({ to: request(item.id), what: t('overview.chat'), title: d(item.title) })),
      ...initiatives
        .filter(isUpcoming)
        .map((item) => ({ to: action(item.id), what: formatDateTime(item.eventDate), title: d(item.title) })),
      ...mine
        .filter((item) => item.status === 'open' && item.offerCount === 0)
        .map((item) => ({ to: request(item.id), what: t('help.noOffersYet'), title: d(item.title) })),
      ...mine
        .filter((item) => item.status === 'open' && item.awaitsMatch)
        .map((item) => ({ to: request(item.id), what: t('overview.matchInReview'), title: d(item.title) })),
      ...mine
        .filter((item) => item.status === 'pending')
        .map((item) => ({ to: request(item.id), what: t('overview.inReview'), title: d(item.title) })),
      ...initiatives
        .filter((item) => item.status === 'pending')
        .map((item) => ({ to: action(item.id), what: t('overview.inReview'), title: d(item.title) })),
    ]
  }

  const all = items()
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:px-6 md:pt-8 md:pb-20">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="display text-[min(14vw,4rem)] wrap-anywhere md:text-8xl">{t('overview.hello', { name: user.name.split(' ')[0] })}</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            {data && all.length === 0 ? t('overview.nothing') : t('overview.subtitle')}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/help/new">{t('home.askForHelp')}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-2 border-foreground">
            <Link to="/help">{t('home.offerHelp')}</Link>
          </Button>
        </div>
      </div>

      {error ? (
        <div className="mt-8">
          <ErrorState error={error} onRetry={reload} />
        </div>
      ) : !data ? (
        <div role="status" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only">{t('common.loading')}</span>
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : (
        all.length > 0 && (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {all.slice(0, MAX_ITEMS).map((item) => (
              <li key={`${item.to} ${item.what}`}>
                <OverviewCard {...item} />
              </li>
            ))}
          </ul>
        )
      )}
      {all.length > MAX_ITEMS && (
        <Link
          to="/my"
          className="mt-5 inline-flex min-h-10 items-center gap-2 font-semibold text-primary underline underline-offset-4"
        >
          {t('overview.more', { count: all.length - MAX_ITEMS })}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </section>
  )
}

function OverviewCard({ to, what, title, urgent = false }: Item) {
  return (
    <Link
      to={to}
      className={cn(
        'flex h-full min-h-32 flex-col justify-between gap-5 rounded-2xl border-2 p-5 outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        urgent ? 'border-accent bg-accent/15' : 'bg-card',
      )}
    >
      <span className={cn('text-sm', urgent ? 'font-bold' : 'font-medium text-muted-foreground')}>{what}</span>
      <span className="flex items-end justify-between gap-3">
        <span className="line-clamp-3 min-w-0 font-heading text-xl leading-tight font-bold tracking-tight wrap-anywhere">
          {title}
        </span>
        <ArrowRight aria-hidden className="size-5 shrink-0" />
      </span>
    </Link>
  )
}
