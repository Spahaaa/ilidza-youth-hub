import { ArrowLeft, FileQuestion } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { MessagePage } from '@/components/common/MessagePage'
import { Paper } from '@/components/common/Paper'
import { ReportButton } from '@/components/common/ReportButton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { CategoryIcon } from '@/components/help/CategoryIcon'
import { ChatBox } from '@/components/help/ChatBox'
import { MyOffer, OfferForm } from '@/components/help/OfferForm'
import { OfferList } from '@/components/help/OfferList'
import { AdminActions, OwnerActions } from '@/components/help/RequestActions'
import { StatusTimeline } from '@/components/help/StatusTimeline'
import { PageShell } from '@/components/layout/PageShell'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n'
import { ApiError, api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { categoryLabel } from '@/lib/labels'
import type { HelpRequestDetail } from '@/types'

export function HelpDetailPage() {
  const { t } = useI18n()
  const d = useDemoText()
  const id = Number(useParams().id)
  const { data: request, error, loading, reload } = useFetch(() => api.help.get(id), [id])

  if (error instanceof ApiError && error.status === 404) {
    return (
      <MessagePage
        tabTitle={t('help.notFoundPage')}
        icon={FileQuestion}
        title={t('help.notFoundTitle')}
        text={t('help.notFoundText')}
      />
    )
  }
  return (
    <PageShell title={request && !loading ? d(request.title) : t('nav.help')}>
      <Link
        to="/help"
        className="mb-6 inline-flex h-10 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t('help.allRequests')}
      </Link>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading || !request ? (
        <LoadingState variant="detail" />
      ) : (
        <RequestView request={request} onChanged={reload} />
      )}
    </PageShell>
  )
}

// One sentence about what happens next, for the people it concerns
function nextStep({ status, viewer, awaitsMatch, askedVolunteer }: HelpRequestDetail): TranslationKey | null {
  if (status === 'pending') return askedVolunteer ? 'help.askedHint' : 'help.pendingHint'
  if (status === 'open' && viewer.isOwner && awaitsMatch) return 'help.chosenHint'
  if (status === 'open' && viewer.myOffer?.status === 'chosen') return 'help.chosenVolunteerHint'
  if (status === 'open' && viewer.isOwner) return 'help.openHint'
  if (status === 'matched' && viewer.canWriteChat) return 'help.matchedHint'
  return null
}

// The viewer flags come from the server and decide what each person sees.
function RequestView({ request, onChanged }: { request: HelpRequestDetail; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatRelative } = useFormat()
  const { status, viewer } = request
  const hint = nextStep(request)
  const isActive = status === 'pending' || status === 'open' || status === 'matched'
  const mustDecide =
    viewer.isOwner && status === 'open' && !request.awaitsMatch && request.offers.some((offer) => offer.status === 'pending')
  const seesOffers = (viewer.isOwner || viewer.isAdmin) && (status === 'open' || request.offers.length > 0)
  const chat = <ChatBox key={request.id} request={request} onOutdated={onChanged} />

  return (
    <>
      <header>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <StatusBadge kind="help" status={status} />
          <p className="flex items-center gap-2 text-sm font-medium text-primary">
            <CategoryIcon category={request.category} className="size-5" />
            {t(categoryLabel(request.category))}
          </p>
        </div>
        <h1 className="mt-4 max-w-4xl text-4xl leading-[1.02] wrap-anywhere md:text-5xl">{d(request.title)}</h1>
        <p className="mt-4 wrap-anywhere text-muted-foreground">
          {t('help.requester')}{' '}
          <span className="font-semibold text-foreground">{request.requester?.displayName ?? t('help.someone')}</span>
          {request.isAnonymous && request.requester && ` (${t('help.isAnonymous')})`}
          {' · '}
          {t('help.sentOn', { date: formatRelative(request.createdAt) })}
          {request.completedAt && ` · ${t('help.completedOn', { date: formatRelative(request.completedAt) })}`}
        </p>
      </header>

      {/* Somebody waits for an answer, so this comes before everything else. */}
      {mustDecide && (
        <div className="mt-8">
          <OfferList request={request} onChanged={onChanged} />
        </div>
      )}

      <div className={mustDecide ? 'mt-12' : 'mt-8'}>
        <StatusTimeline request={request} />
        {hint && !mustDecide && <p className="mt-4 text-lg text-pretty">{t(hint)}</p>}
        {request.adminNote && (
          <div className="mt-5 rounded-2xl border border-accent bg-accent/10 p-5">
            <h2 className="text-base">{t('help.adminNote')}</h2>
            <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{d(request.adminNote)}</p>
          </div>
        )}
      </div>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-10">
          {viewer.canWriteChat && chat}
          <Paper className="sm:p-9">
            <h2 className="sr-only">{t('help.description')}</h2>
            <p className="text-lg leading-relaxed whitespace-pre-wrap wrap-anywhere">{d(request.description)}</p>
          </Paper>
          {viewer.canReadChat && !viewer.canWriteChat && chat}
          {seesOffers && !mustDecide && <OfferList request={request} onChanged={onChanged} />}
        </div>

        <aside className="space-y-5 empty:hidden">
          {request.thankYou && (
            <blockquote className="rounded-2xl border border-accent bg-accent/10 p-5">
              <p className="font-semibold">{t('help.thankYouTitle')}</p>
              <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{d(request.thankYou)}</p>
            </blockquote>
          )}
          {request.hours !== null && <HoursGiven request={request} hours={request.hours} />}
          {viewer.isOwner && isActive && <OwnerActions request={request} onChanged={onChanged} />}
          {viewer.myOffer && <MyOffer offer={viewer.myOffer} onChanged={onChanged} />}
          {viewer.canOffer && <OfferForm requestId={request.id} onChanged={onChanged} />}
          {viewer.isAdmin && isActive && <AdminActions request={request} onChanged={onChanged} />}
          {!viewer.isOwner && !viewer.isAdmin && <ReportButton kind="request" id={request.id} />}
        </aside>
      </div>
    </>
  )
}

// The result of it all: how much time somebody gave
function HoursGiven({ request, hours }: { request: HelpRequestDetail; hours: number }) {
  const { t } = useI18n()
  const { formatNumber } = useFormat()
  return (
    <section className="rounded-2xl bg-deep p-6 text-white shadow-sm">
      <p>
        <span className="block font-heading text-8xl leading-none font-bold tracking-tighter">
          {formatNumber(hours)}
        </span>
        <span className="mt-2 block text-xl font-semibold">{t('help.hoursGiven', { count: hours })}</span>
      </p>
      {request.matchedVolunteer && (
        <p className="mt-4 border-t border-white/25 pt-4 wrap-anywhere">
          {t('help.hoursFrom', { name: request.matchedVolunteer.displayName })}
        </p>
      )}
    </section>
  )
}
