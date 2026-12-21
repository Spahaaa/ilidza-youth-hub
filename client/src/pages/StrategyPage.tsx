import { ArrowDown, FlaskConical, ScrollText, SearchX } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { StatusBadge } from '@/components/common/StatusBadge'
import { PageShell } from '@/components/layout/PageShell'
import { WaterLines } from '@/components/layout/WaterLines'
import { MeasureCard } from '@/components/strategy/MeasureCard'
import { MeasureFilters } from '@/components/strategy/MeasureFilters'
import type { MeasureFilter } from '@/components/strategy/MeasureFilters'
import { Button } from '@/components/ui/button'
import { useDebounced } from '@/hooks/useDebounced'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { STRATEGY_STATUSES, statusLabel } from '@/lib/labels'
import { matchesSearch } from '@/lib/measureText'
import { countStatus, officialOnly } from '@/lib/strategy'
import type { StrategyMeasure } from '@/types'

const NO_FILTER: MeasureFilter = { search: '', area: 'all', status: 'all' }

// What the municipality promised to young people, and what we know about it. Public.
export function StrategyPage() {
  const { t } = useI18n()
  const [filter, setFilter] = useState(NO_FILTER)
  const q = useDebounced(filter.search.trim())
  const { area, status } = filter

  // All measures for the summary, and the filtered ones for the list
  const all = useFetch(() => api.strategy.list(), [])
  const found = useFetch(async () => {
    // The server knows only the Bosnian quotes, so we search here, in both languages.
    const { items } = await api.strategy.list({
      area: area === 'all' ? undefined : area,
      status: status === 'all' ? undefined : status,
    })
    return { items: items.filter((measure) => matchesSearch(measure, q)), isFiltered: q !== '' || area !== 'all' || status !== 'all' }
  }, [q, area, status])

  function results() {
    if (found.error) {
      const retry = () => {
        void found.reload()
        void all.reload()
      }
      return <ErrorState error={found.error} onRetry={retry} />
    }
    if (!found.data) return <LoadingState variant="detail" />
    const { items, isFiltered } = found.data
    if (items.length > 0) {
      return (
        <ul className="space-y-5">
          {items.map((measure) => (
            <li key={measure.id}>
              <MeasureCard measure={measure} />
            </li>
          ))}
        </ul>
      )
    }
    return isFiltered ? (
      <EmptyState
        icon={SearchX}
        title={t('help.noResultsTitle')}
        text={t('strategy.noResultsText')}
        action={
          <Button variant="outline" onClick={() => setFilter(NO_FILTER)}>
            {t('help.clearFilters')}
          </Button>
        }
      />
    ) : (
      <EmptyState icon={ScrollText} title={t('strategy.emptyTitle')} text={t('strategy.emptyText')} />
    )
  }

  const measures = all.data?.items ?? []
  return (
    <PageShell title={t('strategy.title')}>
      <header className="relative overflow-hidden rounded-2xl bg-deep p-6 text-white sm:p-10">
        <WaterLines className="mask-l-from-30% text-teal-200 opacity-60" />
        <div className="relative">
          <h1 className="display max-w-4xl text-[min(12vw,3.5rem)] md:text-8xl">{t('strategy.title')}</h1>
          <p className="mt-4 max-w-xl text-lg text-pretty text-white/90">{t('strategy.subtitle')}</p>
          {measures.length > 0 && <Summary measures={measures} />}
          {/* On small screens the guide is below all the measures. */}
          <a
            href="#status-guide"
            className="mt-5 inline-flex min-h-10 items-center gap-1.5 font-semibold underline underline-offset-4 lg:hidden"
          >
            {t('strategy.guideTitle')}
            <ArrowDown aria-hidden className="size-4" />
          </a>
        </div>
      </header>

      {measures.some((measure) => measure.isSample) && (
        <p className="mt-5 flex gap-3 rounded-2xl border border-accent bg-accent/10 p-5 text-pretty">
          <FlaskConical aria-hidden className="mt-0.5 size-5 shrink-0" />
          {t('strategy.sampleNote')}
        </p>
      )}

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0 space-y-8">
          <h2 className="sr-only">{t('strategy.measures')}</h2>
          <MeasureFilters filter={filter} onChange={setFilter} />
          {results()}
        </section>
        <StatusGuide />
      </div>
    </PageShell>
  )
}

// How many official measures have each status. The invented samples are counted separately:
// otherwise the page would say that something is implemented because of an example.
function Summary({ measures }: { measures: StrategyMeasure[] }) {
  const { t } = useI18n()
  const { formatNumber } = useFormat()
  const official = officialOnly(measures)
  const pills = [
    ...STRATEGY_STATUSES.map((status) => ({
      label: t(statusLabel({ kind: 'strategy', status })),
      count: countStatus(official, status),
    })),
    { label: t('common.sampleData'), count: measures.length - official.length },
  ]
  return (
    <div className="mt-8">
      <p className="font-medium">{t('strategy.officialCount', { count: official.length })}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {pills.map(({ label, count }, index) => (
          <li
            key={label}
            className={
              index === pills.length - 1
                ? 'rounded-full border border-dashed border-white/70 bg-deep px-4 py-1.5 text-sm'
                : 'rounded-full bg-white px-4 py-1.5 text-sm text-foreground'
            }
          >
            <span className="font-bold tabular-nums">{formatNumber(count)}</span> {label}
          </li>
        ))}
      </ul>
    </div>
  )
}

// "How to read the statuses"
function StatusGuide() {
  const { t } = useI18n()
  return (
    <aside id="status-guide" className="scroll-mt-28 rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-28">
      <h2 className="text-xl">{t('strategy.guideTitle')}</h2>
      <dl className="mt-5 space-y-5">
        {STRATEGY_STATUSES.map((status) => (
          <div key={status}>
            <dt>
              <StatusBadge kind="strategy" status={status} />
            </dt>
            <dd className="mt-1.5 text-sm text-pretty">{t(`strategy.guide.${status}`)}</dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}
