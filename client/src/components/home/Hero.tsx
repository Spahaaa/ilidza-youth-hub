import { ArrowDown, LifeBuoy } from 'lucide-react'
import { Link } from 'react-router'
import { RightNow } from '@/components/home/RightNow'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import type { InitiativeListItem, Stats } from '@/types'

interface HeroProps {
  stats: Stats | undefined
  nextAction: InitiativeListItem | undefined
  isFirst: boolean // false when the personal overview is above it
}

export function Hero({ stats, nextAction, isFirst }: HeroProps) {
  const { t } = useI18n()
  const Title = isFirst ? 'h1' : 'h2'
  return (
    <section
      className={cn(
        'relative mx-auto flex max-w-[110rem] flex-col justify-center px-4 py-8 sm:px-8 lg:px-12',
        isFirst && 'min-h-[calc(100svh-8rem)] sm:min-h-[calc(100svh-8.75rem)]',
      )}
    >
      <div className="relative">
        <Title className="display -ml-[0.02em] text-[min(calc((100vw-2rem)/8.1),30svh)] leading-[0.86] whitespace-nowrap sm:text-[min(calc((100vw-4rem)/8.1),30svh)] lg:text-[min(calc((100vw-6rem)/8.1),30svh,13.5rem)]">
          <span className="block">{t('common.mottoFrom')} </span>
          {t('common.mottoTo')}
          {/* The full stop of the sentence is the spring where the river starts. */}
          <span data-river="spring" className="ml-[0.06em] inline-block size-[0.17em] rounded-full" />
        </Title>
        {/* Next to the short second line on wide screens, below the buttons on small ones */}
        <RightNow
          stats={stats}
          nextAction={nextAction}
          className="absolute top-[calc(50%+0.75rem)] right-0 hidden w-[clamp(23rem,37%,36rem)] rotate-1 text-base lg:block"
        />
      </div>
      <div className="relative mt-16 max-w-[64%] md:max-w-sm lg:mt-12 lg:max-w-md">
        {/* On small screens, the river has to get out of the way of the text quickly. */}
        <span data-river="bend" className="absolute top-0 left-[calc(100%+5rem)] size-px md:top-24 md:left-[calc(100%+9rem)] lg:hidden" />
        <p className="text-pretty sm:text-lg md:text-xl">{t('home.intro')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/help/new">{t('home.askForHelp')}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-2 border-foreground">
            <Link to="/help">{t('home.offerHelp')}</Link>
          </Button>
        </div>
        <Link
          to="/now"
          className="mt-5 inline-flex min-h-10 items-center gap-2 font-semibold text-primary underline underline-offset-4"
        >
          <LifeBuoy aria-hidden className="size-5 shrink-0" />
          {t('home.now')}
        </Link>
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <ArrowDown aria-hidden className="size-4 shrink-0" />
          {t('home.scrollHint')}
        </p>
        <RightNow stats={stats} nextAction={nextAction} className="mt-8 -rotate-1 lg:hidden" />
      </div>
      <span data-river="bend" className="absolute right-[13%] bottom-24 size-px md:right-[9%] md:-bottom-24" />
    </section>
  )
}
