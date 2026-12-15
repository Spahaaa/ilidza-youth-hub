import { ArrowDown } from 'lucide-react'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/common/StatusBadge'
import { River } from '@/components/home/River'
import { RiverGauge, StoneBridge, TreeAvenue } from '@/components/home/Scenery'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n'
import { APP_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { HelpStatus } from '@/types'

// The journey of one request, told with the real statuses of the app
const STOPS: { status: HelpStatus; title: TranslationKey; text: TranslationKey }[] = [
  { status: 'pending', title: 'home.pendingTitle', text: 'home.pendingText' },
  { status: 'open', title: 'home.openTitle', text: 'home.openText' },
  { status: 'matched', title: 'home.matchedTitle', text: 'home.matchedText' },
  { status: 'completed', title: 'home.completedTitle', text: 'home.completedText' },
]

export function HomePage() {
  const { t } = useI18n()
  useEffect(() => {
    document.title = APP_NAME
  }, [])

  return (
    <River>
      <Hero />

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="max-w-[62%] pt-10 text-[min(2.25rem,10vw)] leading-[0.95] sm:text-5xl md:max-w-[50%] md:pt-20 lg:text-7xl">
          {t('home.journeyTitle')}
        </h2>
        <ol className="mt-16 space-y-32 md:mt-24 md:space-y-48">
          {STOPS.map((stop, index) => (
            <Stop key={stop.status} {...stop} onLeft={index % 2 === 0} />
          ))}
        </ol>
      </section>

      {/* The river runs down the left side here and then turns under the middle arch. */}
      <section className="relative pt-40 md:pt-56">
        <div className="mx-auto flex max-w-6xl items-center px-4 sm:px-6">
          <span className="flex flex-1 justify-center">
            <span data-river="bend" className="size-px" />
          </span>
          <div className="w-[68%] shrink-0 md:w-[54%]">
            <h2 className="text-[min(2.25rem,10vw)] leading-[0.95] sm:text-5xl lg:text-7xl">{t('home.bridgeTitle')}</h2>
            <p className="mt-5 max-w-lg text-pretty text-muted-foreground sm:text-lg">{t('home.bridgeText')}</p>
            <Button asChild size="lg" variant="outline" className="mt-7 border-2 border-foreground">
              <Link to="/actions">{t('home.bridgeButton')}</Link>
            </Button>
          </div>
        </div>
        <span data-river="bend" className="absolute bottom-16 left-1/2 size-px" />
        <StoneBridge className="relative mt-32 block h-48 w-full sm:h-64 md:mt-44 lg:h-80" />
      </section>

      <section className="mx-auto flex max-w-6xl items-center gap-10 px-4 pt-32 pb-40 sm:px-6 md:pt-44 md:pb-60">
        <RiverGauge className="hidden h-105 shrink-0 overflow-hidden rounded-b-3xl lg:block" />
        <div className="w-[68%] shrink-0 md:w-[46%]">
          <h2 className="text-[min(2.25rem,10vw)] leading-[0.95] sm:text-5xl lg:text-7xl">{t('home.gaugeTitle')}</h2>
          <p className="mt-5 max-w-md text-pretty text-muted-foreground sm:text-lg">{t('home.gaugeText')}</p>
          <Button asChild size="lg" variant="outline" className="mt-7 border-2 border-foreground">
            <Link to="/strategy">{t('home.gaugeButton')}</Link>
          </Button>
        </div>
        <span className="flex flex-1 justify-center">
          <span data-river="bend" className="size-px" />
        </span>
      </section>
      <span data-river="end" className="absolute -bottom-16 left-[58%] size-px" />
    </River>
  )
}

function Hero() {
  const { t } = useI18n()
  return (
    <section className="relative">
      <div className="relative mx-auto flex min-h-[calc(100svh-5.75rem)] max-w-6xl flex-col justify-center px-4 py-10 sm:px-6">
        <h1 className="-ml-[0.03em] max-w-[9ch] text-[min(16.5vw,21svh)] leading-[0.84] tracking-[-0.055em] text-wrap">
          {t('common.motto')}
          {/* The full stop of the sentence is the spring where the river starts. */}
          <span data-river="spring" className="ml-[0.06em] inline-block size-[0.17em] rounded-full" />
        </h1>
        <div className="relative mt-10 max-w-[64%] md:max-w-md">
          <p className="text-pretty sm:text-lg md:text-xl">{t('home.intro')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/help/new">{t('home.askForHelp')}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-2 border-foreground">
              <Link to="/help">{t('home.offerHelp')}</Link>
            </Button>
          </div>
          <p className="mt-7 flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <ArrowDown aria-hidden className="size-4 shrink-0" />
            {t('home.scrollHint')}
          </p>
        </div>
        {/* On phones the river keeps to the right, next to the text. */}
        <span data-river="bend" className="absolute right-[13%] bottom-24 size-px md:hidden" />
      </div>
      <TreeAvenue className="pointer-events-none absolute right-0 bottom-6 hidden w-[30vw] max-w-lg lg:block" />
    </section>
  )
}

interface StopProps {
  status: HelpStatus
  title: TranslationKey
  text: TranslationKey
  onLeft: boolean
}

// One stop on the bank. The river bends to the other side, where the boat passes by.
function Stop({ status, title, text, onLeft }: StopProps) {
  const { t } = useI18n()
  return (
    <li className={cn('flex items-center', !onLeft && 'flex-row-reverse')}>
      <PaperNote className={cn('w-[70%] shrink-0 md:w-[46%]', onLeft ? '-rotate-1' : 'rotate-1')}>
        <StatusBadge kind="help" status={status} />
        <h3 className="mt-4 text-3xl leading-none sm:text-5xl">{t(title)}</h3>
        <p className="mt-4 text-pretty sm:text-lg">{t(text)}</p>
      </PaperNote>
      <span className="flex flex-1 justify-center">
        <span data-river={status === 'matched' ? 'meeting' : 'bend'} className="size-px" />
      </span>
    </li>
  )
}

// A sheet of paper that still shows the creases from being folded into a boat
function PaperNote({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('relative border-2 border-foreground bg-card p-6 sm:p-9', className)}>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path
          d="M50 0V100M0 50H100M0 100 50 50 100 100M0 0 50 50 100 0"
          className="fill-none stroke-foreground"
          strokeWidth="1"
          opacity=".09"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="relative">{children}</div>
    </div>
  )
}
