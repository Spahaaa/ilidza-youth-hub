import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { CountUp } from '@/components/common/CountUp'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { DEMO_MODE } from '@/lib/constants'
import { RiverSide } from './RiverSide'
import { bigTitle } from './bigTitle'

// Where the story of one request ends: what all of them add up to. The river passes on the right.
export function LiveNumbers() {
  const { t } = useI18n()
  const { data } = useFetch(() => api.stats.get(), [])
  const numbers = [
    { value: data?.help.volunteerHours, label: t('impact.volunteerHours') },
    { value: data?.help.completed, label: t('impact.helpCompleted') },
    { value: data?.help.activeVolunteers, label: t('impact.activeVolunteers') },
    { value: data?.initiatives.completed, label: t('impact.actionsDelivered') },
  ]
  return (
    <section className="mx-auto flex max-w-6xl items-center px-4 pt-60 sm:px-6 md:pt-88">
      <div className="w-[68%] shrink-0 md:w-[56%]">
        <h2 className={bigTitle}>{t('home.numbersTitle')}</h2>
        {DEMO_MODE && <p className="mt-4 text-sm text-muted-foreground">{t('impact.testData')}</p>}
        <dl className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 md:gap-y-12">
          {numbers.map(({ value, label }) => (
            <div key={label} className="flex flex-col-reverse justify-end border-t-2 border-foreground pt-3">
              <dt className="mt-1 text-sm text-pretty sm:text-lg">{label}</dt>
              <dd className="font-heading text-6xl leading-none font-bold tracking-tighter tabular-nums sm:text-7xl lg:text-8xl">
                {/* The dash keeps the place while the numbers load, or if they can't. */}
                {value === undefined ? '–' : <CountUp value={value} />}
              </dd>
            </div>
          ))}
        </dl>
        <Link
          to="/impact"
          className="mt-8 inline-flex min-h-10 items-center gap-2 font-semibold text-primary underline underline-offset-4"
        >
          {t('home.numbersLink')}
          <ArrowRight aria-hidden className="size-4 shrink-0" />
        </Link>
      </div>
      <RiverSide />
    </section>
  )
}
