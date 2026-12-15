import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/common/StatusBadge'
import { River } from '@/components/home/River'
import { StoneBridge } from '@/components/home/StoneBridge'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n'
import { APP_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { HelpStatus, StrategyStatus } from '@/types'

const EASE = [0.2, 0.8, 0.25, 1] as const

// One request, told with the real statuses of the app
const STOPS: { status: HelpStatus; time: TranslationKey; title: TranslationKey; text: TranslationKey }[] = [
  { status: 'pending', time: 'home.pendingTime', title: 'home.pendingTitle', text: 'home.pendingText' },
  { status: 'open', time: 'home.openTime', title: 'home.openTitle', text: 'home.openText' },
  { status: 'matched', time: 'home.matchedTime', title: 'home.matchedTitle', text: 'home.matchedText' },
  { status: 'completed', time: 'home.completedTime', title: 'home.completedTitle', text: 'home.completedText' },
]

const STRATEGY_URL =
  'https://opcinailidza.ba/dokumenti/76/sluzba-za-obrazovanje-kulturu-sport-i-informisanje/7843/sazetak-strategije-prema-mladima-opcine-ilidza.pdf'

// Exact quotes from the official document. TODO (Phase 12): read them from /api/strategy instead.
const PROMISES: { code: string; title: string; status: StrategyStatus }[] = [
  { code: '1.2.1', title: 'Smanjiti finansijske barijere za nastavak obrazovanja i usavršavanja.', status: 'planned' },
  { code: '1.3.1', title: 'Jačati podršku i povećati broj mladih koji pokreću vlastiti biznis.', status: 'planned' },
  { code: '2.3.1', title: 'Uspostaviti bazu podataka o mladima u riziku i njihovim potrebama.', status: 'not_verified' },
  { code: '2.5.1', title: 'Unaprijediti zdravstvenu pismenost i dostupnost usluga za mlade.', status: 'planned' },
  { code: '3.1.2', title: 'Podržati razvoj i jačanje omladinskog sektora.', status: 'planned' },
  { code: '3.1.4', title: 'Modernizacija postojećih sportskih i kulturnih objekata.', status: 'planned' },
]

const bigTitle = 'text-[min(2.5rem,10.5vw)] leading-[0.95] sm:text-5xl lg:text-7xl'

export function HomePage() {
  const { t } = useI18n()
  useEffect(() => {
    document.title = APP_NAME
  }, [])

  return (
    <River>
      <Hero />

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-[62%] pt-16 md:max-w-[52%] md:pt-32">
          <h2 className={bigTitle}>{t('home.journeyTitle')}</h2>
          <p className="mt-5 text-sm text-muted-foreground">{t('home.journeyNote')}</p>
        </div>
        <ol className="mt-20 space-y-36 md:mt-32 md:space-y-56">
          {STOPS.map((stop, index) => (
            <Stop key={stop.status} {...stop} onLeft={index % 2 === 0} />
          ))}
        </ol>
      </section>

      {/* The river runs down the left side here and then turns under the middle arch. */}
      <section className="relative pt-40 md:pt-64">
        <div className="mx-auto flex max-w-6xl items-center px-4 sm:px-6">
          <span className="flex flex-1 justify-center">
            <span data-river="bend" className="size-px" />
          </span>
          <div className="w-[64%] shrink-0 md:w-[56%]">
            <h2 className={bigTitle}>{t('home.bridgeTitle')}</h2>
            <p className="mt-6 max-w-lg text-pretty text-muted-foreground sm:text-lg">{t('home.bridgeText')}</p>
            <Button asChild size="lg" variant="outline" className="mt-8 border-2 border-foreground">
              <Link to="/actions">{t('home.bridgeButton')}</Link>
            </Button>
          </div>
        </div>
        <span data-river="bend" className="absolute bottom-16 left-1/2 size-px" />
        <StoneBridge className="relative mt-32 block h-48 w-full sm:h-64 md:mt-44 lg:h-88" />
      </section>

      <Promises />
    </River>
  )
}

function Hero() {
  const { t } = useI18n()
  return (
    <section className="relative mx-auto flex min-h-[calc(100svh-5.75rem)] max-w-6xl flex-col justify-center px-4 py-10 sm:px-6">
      <h1 className="-ml-[0.03em] max-w-[9ch] text-[min(16.5vw,22svh)] leading-[0.84] tracking-[-0.055em] text-wrap">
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
        <p className="mt-7 flex items-center gap-2 text-sm text-muted-foreground">
          <ArrowDown aria-hidden className="size-4 shrink-0" />
          {t('home.scrollHint')}
        </p>
      </div>
      <span data-river="bend" className="absolute right-[13%] bottom-24 size-px md:right-[9%] md:-bottom-24" />
    </section>
  )
}

interface StopProps {
  status: HelpStatus
  time: TranslationKey
  title: TranslationKey
  text: TranslationKey
  onLeft: boolean
}

// One moment of the story on the bank. The river bends to the other side, where the boat passes.
function Stop({ status, time, title, text, onLeft }: StopProps) {
  const { t } = useI18n()
  const still = useReducedMotion()
  return (
    // The row is what we watch: a folded sheet has no visible area, so it would never open.
    <motion.li
      className={cn('flex items-center', !onLeft && 'flex-row-reverse')}
      initial={still ? 'open' : 'folded'}
      whileInView="open"
      viewport={{ once: true, amount: 0.45 }}
    >
      <Unfold className={cn('w-[70%] shrink-0 md:w-[48%]', onLeft ? '-rotate-1' : 'rotate-1')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">{t(time)}</span>
          <StatusBadge kind="help" status={status} />
        </div>
        <h3 className="mt-8 text-[min(2rem,8.5vw)] leading-none sm:text-5xl lg:mt-12 lg:text-6xl">{t(title)}</h3>
        <p className="mt-4 text-pretty sm:text-lg">{t(text)}</p>
      </Unfold>
      <span className="flex flex-1 justify-center">
        <span data-river={status === 'matched' ? 'meeting' : 'bend'} className="size-px" />
      </span>
    </motion.li>
  )
}

const unfold = {
  folded: { clipPath: 'inset(50% 0% 50% 0%)' },
  open: { clipPath: 'inset(-1% -1% -1% -1%)' },
}

// A sheet of paper that opens along its middle crease when its row scrolls into view.
// The thin lines are the creases left from being folded into a boat.
function Unfold({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div
      variants={unfold}
      transition={{ duration: 0.8, ease: EASE }}
      className={cn('relative border-2 border-foreground bg-card p-5 sm:p-9', className)}
    >
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path
          d="M50 0V100M0 50H100M0 100 50 50 100 100M0 0 50 50 100 0"
          className="fill-none stroke-foreground"
          strokeWidth="1"
          opacity=".08"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="relative">{children}</div>
    </motion.div>
  )
}

// The river ends in a lake, and the page turns dark: what the municipality promised.
function Promises() {
  const { t } = useI18n()
  return (
    <section className="relative mt-56 pb-28 text-white md:mt-80 md:pb-44">
      <div className="absolute inset-0 -z-20 bg-deep" />
      <span data-river="lake" className="absolute top-40 left-1/2 size-px" />
      <div className="mx-auto max-w-6xl px-4 pt-44 sm:px-6 md:pt-52">
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-end">
          <h2 className={cn(bigTitle, 'lg:text-8xl')}>{t('home.promisesTitle')}</h2>
          <p className="text-pretty text-white/85 sm:text-lg">{t('home.promisesText')}</p>
        </div>
        <ul className="mt-16 border-t border-white/25 md:mt-24">
          {PROMISES.map(({ code, title, status }) => (
            <li
              key={code}
              className="grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-3 border-b border-white/25 py-6 md:grid-cols-[5rem_1fr_auto] md:py-8"
            >
              <span className="text-sm text-white/70 tabular-nums">{code}</span>
              <span lang="bs" className="font-heading text-xl leading-tight font-semibold tracking-tight text-pretty md:text-3xl">
                {title}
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
