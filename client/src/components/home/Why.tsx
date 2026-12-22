import { ArrowUpRight } from 'lucide-react'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { STRATEGY_URL } from '@/lib/strategy'
import { RiverSide } from './river/RiverSide'
import { bigTitle } from './bigTitle'

// From the official summary of the youth strategy: page 2 and page 4 of the PDF.
// Use only facts that we have found in a source ourselves.
const SURVEY = { people: 385, wantOwnBusiness: 56.4 }

// Why this site exists. The river passes on the right.
export function Why() {
  const { t } = useI18n()
  const { formatNumber, formatPercent } = useFormat()
  const facts = [
    { number: formatNumber(SURVEY.people), text: t('home.whySurvey') },
    { number: formatPercent(SURVEY.wantOwnBusiness), text: t('home.whyBusiness') },
  ]
  return (
    <section className="mx-auto flex max-w-7xl items-center px-4 pt-60 sm:px-6 md:pt-88">
      <div className="w-[68%] shrink-0 md:w-[56%]">
        <h2 className={bigTitle}>{t('home.whyTitle')}</h2>
        <ul className="mt-10 space-y-10">
          {facts.map(({ number, text }) => (
            <li key={text}>
              <p>
                <span className="block font-heading text-6xl leading-none font-bold tracking-tighter text-primary sm:text-8xl lg:text-9xl">
                  {number}
                </span>
                <span className="mt-3 block max-w-md text-pretty sm:text-lg">{text}</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted-foreground">
          {t('home.whySource')}{' '}
          <a
            href={STRATEGY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-4"
          >
            {t('home.promisesSource')}
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </p>
      </div>
      <RiverSide />
    </section>
  )
}
