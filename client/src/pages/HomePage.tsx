import { useEffect } from 'react'
import { Link } from 'react-router'
import { bigTitle } from '@/components/home/bigTitle'
import { MyOverview } from '@/components/home/MyOverview'
import { LiveNumbers } from '@/components/home/LiveNumbers'
import { NextActions } from '@/components/home/NextActions'
import { River } from '@/components/home/river/River'
import { RiverSide } from '@/components/home/river/RiverSide'
import { StoneBridge } from '@/components/home/StoneBridge'
import { Why } from '@/components/home/Why'
import { Button } from '@/components/ui/button'
import { isUpcoming } from '@/components/initiatives/InitiativeCard'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { APP_NAME } from '@/lib/constants'
import { Hero } from '@/components/home/Hero'
import { STOPS, Stop } from '@/components/home/Stop'
import { Promises } from '@/components/home/Promises'

export function HomePage() {
  const { t } = useI18n()
  const { user, loading } = useAuth()
  useEffect(() => {
    document.title = APP_NAME
  }, [])
  // Both are used in several places. If they can't load, the page works without them.
  const { data: stats } = useFetch(() => api.stats.get(), [])
  const { data: initiatives } = useFetch(() => api.initiatives.list(), [])
  const nextActions = initiatives?.items.filter(isUpcoming).slice(0, 3) ?? [] // the server sends the nearest one first

  // One boat for every request and every volunteer
  const crew = { requests: stats?.help.total ?? 1, volunteers: stats?.help.activeVolunteers ?? 1 }

  if (loading) return null // only for a moment. Otherwise the page would jump for people who are logged in.
  return (
    <>
      {user && <MyOverview key={user.id} user={user} />}
      <River crew={crew}>
        <Hero stats={stats ?? undefined} nextAction={nextActions[0]} isFirst={!user} />

        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-[62%] pt-16 md:max-w-[52%] md:pt-32">
            <h2 className={bigTitle}>{t('home.journeyTitle')}</h2>
            <p className="mt-5 text-sm text-muted-foreground">{t('home.journeyNote')}</p>
          </div>
          <ol className="mt-20 space-y-48 md:mt-32 md:space-y-56">
            {STOPS.map((stop, index) => (
              <Stop key={stop.status} {...stop} onLeft={index % 2 === 0} />
            ))}
          </ol>
        </section>

        <LiveNumbers stats={stats ?? undefined} />

        {/* The river runs down the left side here and then turns under the middle arch. */}
        <section className="relative pt-60 md:pt-88">
          <div className="mx-auto flex max-w-7xl items-center px-4 sm:px-6">
            <RiverSide />
            <div className="w-[64%] shrink-0 md:w-[56%]">
              <h2 className={bigTitle}>{t('home.bridgeTitle')}</h2>
              <p className="mt-6 max-w-lg text-pretty text-muted-foreground sm:text-lg">{t('home.bridgeText')}</p>
              <Button asChild size="lg" variant="outline" className="mt-8 border-2 border-foreground/80">
                <Link to="/actions">{t('home.bridgeButton')}</Link>
              </Button>
              <NextActions actions={nextActions} />
            </div>
          </div>
          <span data-river="bend" className="absolute bottom-16 left-1/2 size-px" />
          <StoneBridge className="relative z-20 mt-44 block h-48 w-full sm:h-64 md:mt-64 lg:h-88" />
        </section>

        <Why />
        <Promises />
      </River>
    </>
  )
}
