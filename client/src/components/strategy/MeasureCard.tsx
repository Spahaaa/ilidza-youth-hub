import { ArrowUpRight, ChevronDown, Landmark } from 'lucide-react'
import { SampleBadge } from '@/components/common/SampleBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { useDemoText } from '@/lib/demoText'
import { areaLabel } from '@/lib/labels'
import { measureText } from '@/lib/measureText'
import type { StrategyMeasure } from '@/types'

// One measure with its source. "Show description" opens the rest (the browser's own <details>).
export function MeasureCard({ measure }: { measure: StrategyMeasure }) {
  const { lang, t } = useI18n()
  const d = useDemoText()
  const { formatShortDate } = useFormat()
  // The exact quote in Bosnian, our translation in English
  const title = measureText(measure, measure.title, lang)
  const institution = measureText(measure, measure.institution, lang)
  const description = measureText(measure, measure.description, lang)

  return (
    <article className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-sm font-semibold">{measure.code}</span>
        <StatusBadge kind="strategy" status={measure.status} />
        <span className="inline-flex min-h-6 items-center rounded-full border px-2.5 text-xs font-medium">
          {t(areaLabel(measure.area))}
        </span>
        {measure.isSample && <SampleBadge />}
      </div>
      <h3 lang={title.lang} className="mt-4 text-xl leading-snug text-pretty wrap-anywhere sm:text-2xl">
        {title.text}
      </h3>
      <p lang={institution.lang} className="mt-3 flex gap-2 wrap-anywhere text-muted-foreground">
        <Landmark aria-hidden className="mt-1 size-4 shrink-0" />
        <span className="min-w-0">{institution.text}</span>
      </p>

      <details className="group mt-4">
        <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-1.5 rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          {t('strategy.description')}
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <p lang={description.lang} className="mt-1 mb-2 whitespace-pre-wrap wrap-anywhere">
          {description.text}
        </p>
      </details>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t pt-4 text-sm">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold">
            {measure.verifiedAt
              ? t('strategy.verifiedOn', { date: formatShortDate(measure.verifiedAt) })
              : t('strategyStatus.not_verified')}
          </p>
          {measure.evidenceNote && (
            <p className="max-w-prose whitespace-pre-wrap wrap-anywhere text-muted-foreground">
              {d(measure.evidenceNote)}
            </p>
          )}
        </div>
        <a
          href={measure.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1 rounded-md font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t('strategy.source')}
          <span className="sr-only">
            {measure.code}, {t('strategy.newTab')}
          </span>
          <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </div>
    </article>
  )
}
