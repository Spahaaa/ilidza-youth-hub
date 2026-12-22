import { ArrowUpRight, FlaskConical, GraduationCap } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { FilterSelect } from '@/components/common/FilterSelect'
import { LoadingState } from '@/components/common/LoadingState'
import { PageHeader } from '@/components/common/PageHeader'
import { SampleBadge } from '@/components/common/SampleBadge'
import { PageShell } from '@/components/layout/PageShell'
import { Badge } from '@/components/ui/badge'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { OPPORTUNITY_KINDS, opportunityLabel } from '@/lib/labels'
import type { OpportunityKind } from '@/types'

// Scholarships, internships... with the nearest deadline first. Public. An admin adds them.
export function OpportunitiesPage() {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDate } = useFormat()
  const [kind, setKind] = useState<OpportunityKind | 'all'>('all')
  const { data, error, reload } = useFetch(() => api.opportunities.list(), [])
  const shown = data?.items.filter((item) => kind === 'all' || item.kind === kind) ?? []

  return (
    <PageShell title={t('nav.opportunities')}>
      <PageHeader title={t('nav.opportunities')} subtitle={t('opportunities.subtitle')} />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <>
          {data.items.some((item) => item.isSample) && (
            <p className="mb-8 flex gap-3 rounded-2xl border border-accent bg-accent/10 p-5 text-pretty">
              <FlaskConical aria-hidden className="mt-0.5 size-5 shrink-0" />
              {t('opportunities.sampleNote')}
            </p>
          )}
          <div className="mb-8 max-w-xs">
            <FilterSelect
              id="kind-filter"
              label={t('opportunities.kind')}
              value={kind}
              onChange={(value) => setKind(value as OpportunityKind | 'all')}
              options={[
                { value: 'all', text: t('opportunities.allKinds') },
                ...OPPORTUNITY_KINDS.map((value) => ({ value, text: t(opportunityLabel(value)) })),
              ]}
            />
          </div>
          {shown.length === 0 ? (
            <EmptyState icon={GraduationCap} title={t('opportunities.emptyTitle')} text={t('opportunities.emptyText')} />
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {shown.map((item) => (
                <li key={item.id} className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="h-6 px-2.5">
                      {t(opportunityLabel(item.kind))}
                    </Badge>
                    {item.isSample && <SampleBadge />}
                  </div>
                  <h2 className="mt-3 text-2xl leading-tight wrap-anywhere">{d(item.title)}</h2>
                  <p className="mt-1 text-sm font-semibold wrap-anywhere">{d(item.organizer)}</p>
                  <p className="mt-3 mb-5 whitespace-pre-wrap wrap-anywhere text-muted-foreground">{d(item.description)}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                    <p className="font-semibold">
                      {item.deadline
                        ? t('opportunities.until', { date: formatDate(item.deadline) })
                        : t('opportunities.noDeadline')}
                    </p>
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-1 font-semibold text-primary underline underline-offset-4"
                    >
                      {t('opportunities.open')}
                      <span className="sr-only">
                        {d(item.title)}, {t('strategy.newTab')}
                      </span>
                      <ArrowUpRight aria-hidden className="size-4" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageShell>
  )
}
