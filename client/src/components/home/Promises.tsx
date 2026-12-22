import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/common/StatusBadge'
import { bigTitle } from '@/components/home/bigTitle'
import { Harbour } from '@/components/home/Harbour'
import { Button } from '@/components/ui/button'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { measureText } from '@/lib/measureText'
import { STRATEGY_URL, officialOnly } from '@/lib/strategy'

const MAX_PROMISES = 6 // the rest is on the strategy page

// The river ends in a lake, and the page turns dark: what the municipality promised.
export function Promises() {
  const { lang, t } = useI18n()
  const { data } = useFetch(() => api.strategy.list(), [])
  const promises = officialOnly(data?.items ?? [])
    .slice(0, MAX_PROMISES)
    .map((measure) => ({ ...measure, shown: measureText(measure, measure.title, lang) }))
  return (
    <section data-dark-water className="dark relative mt-56 pb-28 md:mt-80 md:pb-44">
      <div className="lake absolute inset-0 -z-20" />
      <span data-river="lake" className="absolute top-40 left-1/2 size-px" />
      <Harbour />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-end">
          <h2 className={bigTitle}>{t('home.promisesTitle')}</h2>
          <p className="text-pretty text-white/85 sm:text-lg">{t('home.promisesText')}</p>
        </div>
        <ul className="mt-16 border-t border-white/25 md:mt-24">
          {promises.map(({ code, shown, status }) => (
            <li
              key={code}
              className="grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-3 border-b border-white/25 py-6 md:grid-cols-[5rem_1fr_auto] md:py-8"
            >
              <span className="text-sm text-white/70 tabular-nums">{code}</span>
              <span lang={shown.lang} className="font-heading text-xl leading-tight font-semibold tracking-tight text-pretty md:text-3xl">
                {shown.text}
              </span>
              <StatusBadge kind="strategy" status={status} className="col-start-2 justify-self-start md:col-start-3" />
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/80">
            {t('home.promisesNote')}{' '}
            <a
              href={STRATEGY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4"
            >
              {t('home.promisesSource')}
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </p>
          <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-white">
            <Link to="/strategy">{t('home.promisesButton')}</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
